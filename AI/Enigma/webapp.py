#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# Flask Web 应用：为 Enigma 提供一个移动友好的 PWA 前端
# 所有函数与关键行均带有中文注释，便于在手机上作为应用使用或通过浏览器 "添加到主屏幕"

from flask import Flask, send_from_directory, request, jsonify
import os
import json

# 从现有的 enigma 模块中导入核心函数与构造函数
from enigma import make_machine, parse_key, build_key_json, generate_random_key, process_text

app = Flask(__name__, static_folder='static', static_url_path='/static')


@app.route('/')
def index():
    # 返回静态前端页面（index.html）
    return send_from_directory('static', 'index.html')


@app.route('/api/generate-key', methods=['POST'])
def api_generate_key():
    # 生成随机密钥的 API
    data = request.get_json() or {}
    num_rotors = int(data.get('num_rotors', 3))
    plugpairs = int(data.get('plugpairs', 3))
    pool = data.get('rotor_pool')
    rotor_pool = pool.split(',') if pool else None
    keyobj = generate_random_key(num_rotors, rotor_pool, plugpairs)
    return jsonify(keyobj)


@app.route('/api/encrypt', methods=['POST'])
def api_encrypt():
    # 加密 API：接收 JSON {text, rotors, rings, positions, reflector, plugboard}
    data = request.get_json() or {}
    text = data.get('text', '')
    rotors = data.get('rotors', [])
    rings = data.get('rings', '')
    positions = data.get('positions', '')
    reflector = data.get('reflector', 'B')
    plugboard = data.get('plugboard', [])
    # 如果前端传入转子为逗号分隔字符串，做兼容处理
    if isinstance(rotors, str):
        rotors = [s.strip() for s in rotors.split(',') if s.strip()]
    # 构造机器并加密
    rotors_objs, refl_obj, plug_obj = make_machine(rotors, rings, positions, reflector, [(p[0], p[1]) for p in plugboard if len(p) == 2])
    ciphertext = process_text(text, rotors_objs, refl_obj, plug_obj)
    key_json = build_key_json(rotors, rings, positions, reflector, plugboard)
    return jsonify({'ciphertext': ciphertext, 'key': json.loads(key_json)})


@app.route('/api/decrypt', methods=['POST'])
def api_decrypt():
    # 解密 API：接收 JSON {text, key}
    data = request.get_json() or {}
    text = data.get('text', '')
    key = data.get('key')
    # key 可以是对象或 JSON 字符串
    if isinstance(key, str):
        keyobj = json.loads(key)
    else:
        keyobj = key or {}
    rotors = keyobj.get('rotors', [])
    rings = keyobj.get('rings', '')
    positions = keyobj.get('positions', '')
    reflector = keyobj.get('reflector', 'B')
    plugboard = keyobj.get('plugboard', [])
    rotors_objs, refl_obj, plug_obj = make_machine(rotors, rings, positions, reflector, [(p[0], p[1]) for p in plugboard if len(p) == 2])
    plaintext = process_text(text, rotors_objs, refl_obj, plug_obj)
    return jsonify({'plaintext': plaintext})


if __name__ == '__main__':
    # 本地开发使用的启动参数；在手机或生产环境中请使用生产 WSGI 服务器
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
