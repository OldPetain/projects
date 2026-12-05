#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# 简易恩尼格码（Enigma）密码机实现，支持加密与解密（可在不同电脑上互相传递密文与密钥解密）
# 所有代码逐行有中文注释，便于学习与复现。
import sys      # 导入 sys 模块，用于访问命令行参数与退出程序
import argparse # 导入 argparse，用于解析命令行参数
import json     # 导入 json，用于序列化/反序列化密钥（可读且易于传输）
import random   # 导入 random 用于随机密钥生成功能
from typing import Dict, List, Tuple # 导入类型提示用的类型


def char_to_index(c: str) -> int: # 定义将字母转换为索引（A->0 ... Z->25）的辅助函数
    return ord(c) - ord('A')     # 使用 ord 计算字符码点并减去 'A' 的码点得到 0-25 范围


def index_to_char(i: int) -> str: # 定义将索引转换回字母的辅助函数
    return chr((i % 26) + ord('A')) # 保证取模 26 后加回 'A' 得到大写字母


# 定义常用的转子与反射镜（使用历史上恩尼格码 I 型常见的一组转子）
ROTOR_WIRINGS = {
    'I':   ('EKMFLGDQVZNTOWYHXUSPAIBRCJ', 'Q'),   # 转子 I 的连线与步进缺口（Notch）位置
    'II':  ('AJDKSIRUXBLHWTMCQGZNPYFVOE', 'E'),   # 转子 II
    'III': ('BDFHJLCPRTXVZNYEIWGAKMUSQO', 'V'),   # 转子 III
    'IV':  ('ESOVPZJAYQUIRHXLNFTGKDCMWB', 'J'),   # 转子 IV
    'V':   ('VZBRGITYUPSDNHLXAWMJQOFECK', 'Z'),   # 转子 V
    # 扩展的转子（历史上 VI/VII/VIII 有双缺口，这里用字符串表示多个缺口）
    'VI':  ('JPGVOUMFYQBENHZRDKASXLICTW', 'ZM'),  # 转子 VI，双缺口 Z 和 M
    'VII': ('NZJHGRCXMYSWBOUFAIVLPEKQDT', 'ZM'),  # 转子 VII，双缺口
    'VIII':('FKQHTLXOCBJSPDZRAMEWNIUYGV', 'ZM'),  # 转子 VIII，双缺口
}

# 反射器 B 的连线（常见历史设置）
REFLECTOR_WIRINGS = {
    'B': 'YRUHQSLDPXNGOKMIEBFZCWVJAT',  # 反射镜 B
    'C': 'FVPJIAOYEDRZXWGCTKUQSBNMHL',  # 反射镜 C（常见历史选项）
}


class Rotor: # 定义 Rotor 类，表示一个转子（包含内部连线、环位移、当前位置、缺口）
    def __init__(self, wiring: str, notch: str, ring_setting: int = 0, position: str = 'A'): # 初始化转子
        self.wiring = wiring                 # 原始连线字符串（从输入端到输出端）
        self.notch = notch                   # 缺口字母或多个缺口组成的字符串（例如 'ZM'）
        self.ring_setting = ring_setting % 26 # 环位移（Ringstellung），0-25 整数
        self.position = position             # 当前物理位置，用字母表示（A-Z）

    def step(self) -> None:                  # 转动转子一个位置（向前）
        # 将 position 从字母推进一个字符（例如 A->B），注意保持 A-Z 循环
        self.position = index_to_char(char_to_index(self.position) + 1)

    def at_notch(self) -> bool:              # 检查当前是否处于缺口位置（用于触发连锁转动）
        return self.position in self.notch   # 如果缺口为多个字符，检查 membership

    def encode_forward(self, c: str) -> str: # 从键盘侧经过转子到反射器侧（正向映射）
        # 计算输入字母在转子内部的索引，考虑位置与环位移
        i = (char_to_index(c) + char_to_index(self.position) - self.ring_setting) % 26
        # 根据连线映射得到输出字母索引
        wired = self.wiring[i]
        # 再将输出字母逆向偏移回外侧参考系并返回
        o = index_to_char((char_to_index(wired) - char_to_index(self.position) + self.ring_setting) % 26)
        return o

    def encode_backward(self, c: str) -> str: # 从反射器侧返回键盘侧（逆向映射），需要查找反向连线
        # 计算输入字母在转子内部的索引，考虑位置与环位移
        i = (char_to_index(c) + char_to_index(self.position) - self.ring_setting) % 26
        # 在连线中找到索引 i 对应的输入字母位置（逆映射）
        wired_index = self.wiring.index(index_to_char(i))
        # 将找到的索引转换回字母并逆向偏移回外侧参考系
        o = index_to_char((wired_index - char_to_index(self.position) + self.ring_setting) % 26)
        return o


class Reflector: # 定义 Reflector 类，用于反射器的简单映射（不可变换）
    def __init__(self, wiring: str): # 初始化反射镜
        self.wiring = wiring       # 连线字符串

    def reflect(self, c: str) -> str: # 将输入字母通过反射器映射
        return self.wiring[char_to_index(c)] # 返回映射后的字母


class Plugboard: # 定义插线板（Plugboard），用于字母对调
    def __init__(self, pairs: List[Tuple[str, str]] = None): # 初始化，接受字母对列表
        self.map = {index_to_char(i): index_to_char(i) for i in range(26)} # 默认映射为自身
        if pairs: # 如果给定了配对，就将对应字母互换
            for a, b in pairs:
                self.map[a] = b
                self.map[b] = a

    def swap(self, c: str) -> str: # 对单个字母进行插线板映射
        return self.map.get(c, c)   # 返回映射后的字母，若不存在则返回自身


def parse_key(key_str: str): # 解析密钥字符串（JSON 格式），返回转子顺序、环设定、初始位置和插线板配置
    # 这里我们采用 JSON 文本作为密钥格式，便于复制粘贴和传输，例如：
    # {"rotors":["I","II","III"],"rings":"AAA","positions":"ABC","reflector":"B","plugboard":["AB","CD"]}
    data = json.loads(key_str)           # 解析 JSON
    rotors = data.get('rotors', [])      # 读取转子序列
    rings = data.get('rings', 'A' * len(rotors)) # 读取环设置（字母形式），默认 A
    positions = data.get('positions', 'A' * len(rotors)) # 读取初始位置
    reflector = data.get('reflector', 'B') # 读取反射器类型，默认 B
    plug_pairs = []                       # 解析插线板对
    for p in data.get('plugboard', []):   # 插线板格式是像 "AB" 的字符串
        if len(p) == 2:
            plug_pairs.append((p[0], p[1]))
    return rotors, rings, positions, reflector, plug_pairs # 返回解析结果


def parse_key_from_file(path: str):
    # 从文件读取密钥 JSON 文本并解析
    with open(path, 'r', encoding='utf-8') as f:
        data = f.read()
    return parse_key(data)


def random_letter():
    # 返回随机大写字母
    return index_to_char(random.randint(0, 25))


def generate_random_key(num_rotors: int = 3, rotor_pool: List[str] = None, plug_pairs_count: int = 3):
    # 生成一个随机密钥字典，包含转子顺序、环设置、初始位置、反射器与插线板
    if rotor_pool is None:
        rotor_pool = list(ROTOR_WIRINGS.keys())
    # 随机选择转子（不重复选择以便多样性），如果池小则允许重复
    if num_rotors <= len(rotor_pool):
        rotors = random.sample(rotor_pool, num_rotors)
    else:
        rotors = [random.choice(rotor_pool) for _ in range(num_rotors)]
    # 随机环与位置
    rings = ''.join(random_letter() for _ in range(num_rotors))
    positions = ''.join(random_letter() for _ in range(num_rotors))
    # 随机选择反射器（从可用的反射器中选一个）
    reflector = random.choice(list(REFLECTOR_WIRINGS.keys()))
    # 随机生成插线板配对（确保字母不重复且配对数量受限）
    letters = list('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
    random.shuffle(letters)
    plugboard = []
    max_pairs = min(13, plug_pairs_count)
    for i in range(0, max_pairs * 2, 2):
        if i + 1 >= len(letters):
            break
        plugboard.append(letters[i] + letters[i+1])
    key = {
        'rotors': rotors,
        'rings': rings,
        'positions': positions,
        'reflector': reflector,
        'plugboard': plugboard,
    }
    return key


def make_machine(rotor_names: List[str], rings: str, positions: str, reflector_name: str, plug_pairs: List[Tuple[str, str]]):
    # 根据解析后的设置创建转子对象、反射器对象和插线板对象
    rotors = [] # 转子对象列表
    # 逐个转子名构造 Rotor 实例
    for i, name in enumerate(rotor_names):
        wiring, notch = ROTOR_WIRINGS[name] # 获取连线与缺口（notch 可能是多个字符）
        ring_setting = char_to_index(rings[i]) if i < len(rings) else 0 # 计算环位移索引
        position = positions[i] if i < len(positions) else 'A' # 读取初始位置
        rotors.append(Rotor(wiring, notch, ring_setting, position)) # 添加构造好的转子
    reflector = Reflector(REFLECTOR_WIRINGS[reflector_name]) # 创建反射器实例
    plugboard = Plugboard(plug_pairs) # 创建插线板实例
    return rotors, reflector, plugboard # 返回整机的三个组成部分


def step_rotors(rotors: List[Rotor]): # 改进的转子转动逻辑（支持多转子并实现经典双步效应）
    # 我们实现通用规则：
    # - 右侧最外转子每次按键都会转动
    # - 如果任意转子当前处于其缺口位置（在转动前检查），则左邻转子也会转动
    # - 这能在三转子机上重现经典的双步（double-step）现象
    n = len(rotors)
    if n == 0:
        return
    # 记录按键前每个转子是否处于缺口位置（可能为多个缺口字符）
    at_notches = [r.at_notch() for r in rotors]
    # 决定哪些转子需要转动
    to_step = [False] * n
    to_step[-1] = True  # 最右侧转子总是转动
    # 如果某个转子在按键前处于缺口，则它的左邻转子也应该转动
    # 从右向左传播这一规则以复现经典行为
    for i in range(n-1, 0, -1):
        if at_notches[i]:
            to_step[i] = True
            to_step[i-1] = True
    # 实际执行转动（每个标记为 True 的转子转动一次）
    for i, do in enumerate(to_step):
        if do:
            rotors[i].step()


def encrypt_char(c: str, rotors: List[Rotor], reflector: Reflector, plugboard: Plugboard) -> str:
    # 对单字符进行恩尼格码加密/解密（过程相同）
    if not c.isalpha():                 # 如果不是字母字符，则直接返回不变（保持空格、标点）
        return c
    c = c.upper()                        # 转换为大写以匹配映射表
    step_rotors(rotors)                  # 每次按键前先转动转子
    c = plugboard.swap(c)                # 通过插线板
    # 通过所有转子（从右到左，因为电流从键盘到反射器经过右边首先）
    for rotor in reversed(rotors):
        c = rotor.encode_forward(c)
    # 经过反射器
    c = reflector.reflect(c)
    # 通过转子回到键盘侧（从左到右）
    for rotor in rotors:
        c = rotor.encode_backward(c)
    c = plugboard.swap(c)                # 再次通过插线板
    return c                             # 返回加密（或解密）后的字符


def process_text(text: str, rotors: List[Rotor], reflector: Reflector, plugboard: Plugboard) -> str:
    # 处理整段文本，逐字符调用 encrypt_char 并拼接结果
    out = []                             # 输出字符列表
    for ch in text:                      # 逐字符处理
        out.append(encrypt_char(ch, rotors, reflector, plugboard))
    return ''.join(out)                  # 将列表拼接为字符串并返回


def build_key_json(rotors: List[str], rings: str, positions: str, reflector: str, plugboard: List[str]) -> str:
    # 将密钥以 JSON 文本的形式序列化，方便复制粘贴与传输
    key = {
        'rotors': rotors,
        'rings': rings,
        'positions': positions,
        'reflector': reflector,
        'plugboard': plugboard,
    }
    return json.dumps(key, separators=(',', ':'), ensure_ascii=False) # 输出紧凑的 JSON 文本


def main(): # 主函数，解析命令行参数并根据模式执行加密或解密
    parser = argparse.ArgumentParser(description='简易恩尼格码（Enigma）加密/解密工具') # 创建解析器
    sub = parser.add_subparsers(dest='cmd') # 添加子命令 encrypt/decrypt

    # 生成随机密钥子命令
    p_gen = sub.add_parser('generate-key', help='生成随机密钥（JSON）')
    p_gen.add_argument('--num-rotors', type=int, default=3, help='转子数量，默认 3')
    p_gen.add_argument('--rotor-pool', default=','.join(ROTOR_WIRINGS.keys()), help='可选转子池，用逗号分隔')
    p_gen.add_argument('--plugpairs', type=int, default=3, help='插线板配对数量（默认 3）')
    p_gen.add_argument('--out', help='将生成的密钥 JSON 写入指定文件')

    # 加密子命令
    p_enc = sub.add_parser('encrypt', help='加密明文，输出密文与密钥')
    input_group = p_enc.add_mutually_exclusive_group(required=True)
    input_group.add_argument('--text', '-t', help='要加密的明文')
    input_group.add_argument('--infile', '-i', help='从文件读取要加密的明文（UTF-8）')
    p_enc.add_argument('--rotors', '-r', default='I,II,III', help='用逗号分隔的转子顺序，例如 I,II,III')
    p_enc.add_argument('--rings', default=None, help='环设置，长度与转子数一致，例如 AAA')
    p_enc.add_argument('--positions', default=None, help='初始转子位置，例如 ABC')
    p_enc.add_argument('--reflector', default='B', help='反射镜，例如 B')
    p_enc.add_argument('--plugboard', default='', help='插线板对，以空格分隔，例如 "AB CD EF"')
    p_enc.add_argument('--outfile', '-o', help='将密文写入指定文件（UTF-8）')
    p_enc.add_argument('--keyout', help='将生成的密钥 JSON 写入指定文件')

    # 解密子命令
    p_dec = sub.add_parser('decrypt', help='使用密钥解密密文')
    input_group2 = p_dec.add_mutually_exclusive_group(required=True)
    input_group2.add_argument('--text', '-t', help='要解密的密文')
    input_group2.add_argument('--infile', '-i', help='从文件读取要解密的密文（UTF-8）')
    key_group = p_dec.add_mutually_exclusive_group(required=True)
    key_group.add_argument('--key', '-k', help='密钥 JSON 文本（encrypt 输出的 key）')
    key_group.add_argument('--keyfile', help='从文件读取密钥 JSON 文本')
    p_dec.add_argument('--outfile', '-o', help='将解密结果写入指定文件（UTF-8）')

    args = parser.parse_args()            # 解析命令行参数
    if args.cmd == 'generate-key':
        # 生成随机密钥并输出或写文件
        pool = [s.strip() for s in args.rotor_pool.split(',') if s.strip()]
        keyobj = generate_random_key(args.num_rotors, pool, args.plugpairs)
        key_json = json.dumps(keyobj, separators=(',', ':'), ensure_ascii=False)
        if args.out:
            with open(args.out, 'w', encoding='utf-8') as f:
                f.write(key_json)
            print('WROTE KEY TO', args.out)
        else:
            print(key_json)
        return

    if args.cmd == 'encrypt':            # 如果是加密操作
        # 读取输入（文本或文件）
        if args.infile:
            with open(args.infile, 'r', encoding='utf-8') as f:
                text_in = f.read()
        else:
            text_in = args.text
        rotor_list = [s.strip() for s in args.rotors.split(',') if s.strip()] # 解析转子顺序
        if args.rings is None:
            rings = 'A' * len(rotor_list) # 默认环设置全为 A
        else:
            rings = args.rings
        if args.positions is None:
            positions = 'A' * len(rotor_list) # 默认初始位置全为 A
        else:
            positions = args.positions
        plug_pairs = [p for p in args.plugboard.split() if p] # 解析插线板参数
        key_json = build_key_json(rotor_list, rings, positions, args.reflector, plug_pairs) # 构造密钥 JSON
        rotors, reflector, plugboard = make_machine(rotor_list, rings, positions, args.reflector, [(p[0], p[1]) for p in plug_pairs if len(p) == 2]) # 构建机器
        ciphertext = process_text(text_in, rotors, reflector, plugboard) # 加密文本
        # 输出或写入密文与密钥，用户可将两者同时发送给对方用于解密
        if args.outfile:
            with open(args.outfile, 'w', encoding='utf-8') as f:
                f.write(ciphertext)
            print('WROTE CIPHERTEXT TO', args.outfile)
        else:
            print('CIPHERTEXT:')
            print(ciphertext)
        if args.keyout:
            with open(args.keyout, 'w', encoding='utf-8') as f:
                f.write(key_json)
            print('WROTE KEY TO', args.keyout)
        else:
            print('\nKEY:')
            print(key_json)
    elif args.cmd == 'decrypt':          # 如果是解密操作
        # 读取密文输入（文本或文件）
        if args.infile:
            with open(args.infile, 'r', encoding='utf-8') as f:
                text_in = f.read()
        else:
            text_in = args.text
        # 解析密钥（支持直接 JSON 字符串或从文件读取）
        if args.keyfile:
            rotors_names, rings, positions, reflector_name, plug_pairs = parse_key_from_file(args.keyfile)
        else:
            rotors_names, rings, positions, reflector_name, plug_pairs = parse_key(args.key)
        # 构造机器
        rotors, reflector, plugboard = make_machine(rotors_names, rings, positions, reflector_name, plug_pairs)
        plaintext = process_text(text_in, rotors, reflector, plugboard) # 解密（与加密过程相同）
        if args.outfile:
            with open(args.outfile, 'w', encoding='utf-8') as f:
                f.write(plaintext)
            print('WROTE PLAINTEXT TO', args.outfile)
        else:
            print('PLAINTEXT:')
            print(plaintext)
    else:
        parser.print_help()               # 未提供子命令则打印帮助信息


if __name__ == '__main__': # 如果作为脚本直接运行，则调用 main
    main()                      # 执行主函数
