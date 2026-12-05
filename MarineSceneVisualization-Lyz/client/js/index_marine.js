    const KNOT_TO_MS = 0.51444;
    const KMH_TO_MS = 0.27778;
    const FPS = 60;
    const UNIT_SCALE = 10;

    const WATER_LEVEL = 0;
    const SEA_BED_LEVEL = -1000 * UNIT_SCALE;

    const BASE_CAM_MIN_Y = (SEA_BED_LEVEL / UNIT_SCALE + 50) * UNIT_SCALE;
    const BASE_CAM_MAX_Y = 3000 * UNIT_SCALE;

    const SUB_MIN_Y = SEA_BED_LEVEL + (50 * UNIT_SCALE);
    const SUB_MAX_Y = 0;
    const AIR_MIN_Y = 200 * UNIT_SCALE;
    const AIR_MAX_Y = 800 * UNIT_SCALE;

    const trajectoryLines = new Map();
    const PATROL_RANGE = 10000 * UNIT_SCALE;
    const WORLD_SIZE = 1000000 * UNIT_SCALE;

    const DEFAULT_DETECTION_RADIUS_M = 3000;

    const FLEET_COLORS = {
        'red': { name: '红色舰队', hex: '#FF3333', label: '🔴' },
        'blue': { name: '蓝色舰队', hex: '#3388FF', label: '🔵' },
        'green': { name: '绿色舰队', hex: '#33FF33', label: '🟢' }
    };

    // 🔧 统一的模型配置表
    const UNIT_MODEL_CONFIG = {
        carrier: {
            model: '/models/模型库/交通/船/航母-辽宁号.json',
            image: '/models/模型库/交通/船/航母-辽宁号.png',
            scale: [75, 60, 305],
            y: 20,
            baseSpeed: 30,
            collisionRadius: 200,
            lookDirection: 'back',
            category: 'surface',
            loadType: 'direct'  // 直接加载JSON
        },
        warship: {
            model: '/models/模型库/交通/船/战舰_01.json',
            image: '/models/模型库/交通/船/战舰_01.png',
            scale: [20, 45, 180],
            y: 15,
            baseSpeed: 30,
            collisionRadius: 120,
            lookDirection: 'back',
            category: 'surface',
            loadType: 'direct'
        },
        submarine: {
            models: {
                default: '/models/模型库/submarine/submarine.json',
                green: '/models/模型库/submarine/submarinegreen.json',
                red: '/models/模型库/submarine/submarinered.json'
            },
            realDimensions: {  // 真实尺寸（米）
                length: 38.11864,
                width: 199.56748,
                height: 62.13006
            },
            scale: [11, 10, 110],  // 用于计算缩放因子
            y: -200,
            baseSpeed: 28,
            collisionRadius: 80,
            lookDirection: 'right',
            category: 'underwater',
            loadType: 'fbx-json',  // 通过JSON配置加载FBX
            placeholder: { shape: 'sphere', color: '#006666' }
        },
        aircraft: {
            model: './models/anti_submarine/anti_submarine.fbx',
            scale: [22, 7, 18],
            realScale: 35,  // 真实缩放基准
            y: 300,
            baseSpeed: 63,
            collisionRadius: 200,
            lookDirection: 'left',
            category: 'air',
            loadType: 'fbx',
            placeholder: { shape: 'cylinder', color: '#0099cc' }
        },
        sonar: {
            model: './models/Buoy/nbt_sonar.fbx',
            scale: [2, 2, 2],
            realScale: 30,
            y: 0,
            baseSpeed: 0,
            collisionRadius: 100,
            lookDirection: 'back',
            category: 'surface',
            loadType: 'fbx',
            placeholder: { shape: 'cube', color: '#003366' }
        }
    };


    // --- 新增：故事模式全局变量 ---
    let globalStartTime = 0;   // 故事开始的绝对时间戳 (ms)
    let globalEndTime = 0;     // 故事结束的绝对时间戳 (ms)
    let storyDuration = 0;     // 故事总时长 (ms)
    let isStoryMode = false;   // 标记位
    let skipHistoryAdd = false;  // 全局控制：true 时跳过添加历史点
    let globalTimeScale = 1;
    let globalModelScale = 1;
    let followedShip = null;
    let isFollowing = false;
    let selectedShip = null;
    let sonarRangeNode = null;
    let simulationMode = 'random';
    let trajectoryDisplayMode = 'selected';
    let isSonarVisualEnabled = false;
    let isCommVisualEnabled = false;
    let worldGridNode = null;

    // 轨迹对象
    let historyVisualNode = null;
    let projectedVisualNode = null;

    let fleetConfigs = [];
    let currentObserverFleetId = 0;

    let isTargetMarkEnabled = false;

    let dataModel, graph3d, seaSurface;
    let ships = [];

    // --- 时间轴核心变量 ---
    let maxSimulationTime = 0;      // 仿真进行的真实最长时间（直播头）
    let currentRenderTime = 0;      // 当前渲染/查看的时间（播放头）
    let isReplayMode = false;       // 是否处于回放模式
    let isPaused = false;
    let lastFrameTimestamp = 0;

    let fleetCounter = 0;

    // 相机跟随旋转/缩放
    let followAzimuth = 0;
    let followElevation = 20 * Math.PI / 180;
    let followDistance = 800 * UNIT_SCALE;
    let isPointerDown = false;
    let lastPointerX = 0;
    let lastPointerY = 0;

    function createFleetHTML(id, defaultColor = 'red') {
        const selRed = defaultColor === 'red' ? 'selected' : '';
        const selBlue = defaultColor === 'blue' ? 'selected' : '';
        const selGreen = defaultColor === 'green' ? 'selected' : '';

        return `
        <div class="config-box" id="fleet-box-${id}" data-id="${id}">
            <div class="config-header">
                <span>舰队组 #${id + 1}</span>
                <button class="delete-fleet-btn" onclick="removeFleetConfig(${id})">删除</button>
            </div>
            <div class="form-group">
                <label>🎨 识别色:</label>
                <select class="color-select" id="inp-color-${id}">
                    <option value="red" ${selRed}>🔴 红色</option>
                    <option value="blue" ${selBlue}>🔵 蓝色</option>
                    <option value="green" ${selGreen}>🟢 绿色</option>
                </select>
            </div>
            <div class="form-group">
                <label class="config-label" style="width:120px;">📶 水声通信距离:</label>
                <input type="number" id="inp-comm-dist-${id}" class="form-input form-input-long" value="30000" min="1000" max="100000" placeholder="1000-100000">
            </div>
            <div class="form-group">
                <label class="config-label">🚢 航母:</label>
                <div class="input-group">
                    <input type="number" id="inp-carrier-${id}" class="form-input" value="1" min="0" max="2" placeholder="0-2">
                    <input type="number" id="inp-carrier-r-${id}" class="form-input form-input-radius" value="3000" min="100" max="20000" placeholder="半径">
                </div>
            </div>
            <div class="form-group">
                <label class="config-label">⛴️ 驱逐舰:</label>
                <div class="input-group">
                    <input type="number" id="inp-warship-${id}" class="form-input" value="2" min="0" max="5" placeholder="0-5">
                    <input type="number" id="inp-warship-r-${id}" class="form-input form-input-radius" value="6000" min="100" max="20000" placeholder="半径">
                </div>
            </div>
            <div class="form-group">
                <label class="config-label">🚤 潜艇:</label>
                <div class="input-group">
                    <input type="number" id="inp-submarine-${id}" class="form-input" value="2" min="0" max="5" placeholder="0-5">
                    <input type="number" id="inp-submarine-r-${id}" class="form-input form-input-radius" value="4000" min="100" max="20000" placeholder="半径">
                </div>
            </div>
            <div class="form-group">
                <label class="config-label">✈️ 反潜机:</label>
                <div class="input-group">
                    <input type="number" id="inp-aircraft-${id}" class="form-input" value="1" min="0" max="3" placeholder="0-3">
                    <input type="number" id="inp-aircraft-r-${id}" class="form-input form-input-radius" value="5000" min="100" max="20000" placeholder="半径">
                </div>
            </div>
            <div class="form-group">
                <label class="config-label">📡 浮标:</label>
                <div class="input-group">
                    <input type="number" id="inp-sonar-${id}" class="form-input" value="2" min="0" max="10" placeholder="0-10">
                    <input type="number" id="inp-sonar-r-${id}" class="form-input form-input-radius" value="15000" min="100" max="20000" placeholder="半径">
                </div>
            </div>
        </div>`;
    }

    function addFleetConfig() {
        const container = document.getElementById('fleetConfigContainer');
        const currentCount = container.children.length;
        if (currentCount >= 3) { alert("最多只能配置 3 组舰队！"); return; }
        const usedColors = new Set();
        const selects = container.querySelectorAll('.color-select');
        selects.forEach(sel => usedColors.add(sel.value));
        const priorities = ['red', 'blue', 'green'];
        let nextColor = 'red';
        for (let c of priorities) {
            if (!usedColors.has(c)) { nextColor = c; break; }
        }
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = createFleetHTML(fleetCounter++, nextColor);
        container.appendChild(tempDiv.firstElementChild);
        updateDeleteButtons();
    }

    function removeFleetConfig(id) {
        const el = document.getElementById(`fleet-box-${id}`);
        if (el) el.remove();
        updateDeleteButtons();
    }

    function updateDeleteButtons() {
        const container = document.getElementById('fleetConfigContainer');
        const btns = container.querySelectorAll('.delete-fleet-btn');
        if (container.children.length <= 1) btns.forEach(b => b.style.display = 'none');
        else btns.forEach(b => b.style.display = 'block');
    }

    addFleetConfig();

    function validateInput(id, name, maxLimit) {
        const input = document.getElementById(id);
        const val = parseInt(input.value);
        input.classList.remove('error');
        if (isNaN(val) || val < 0 || val > maxLimit) {
            alert(`【参数错误】\n${name} 的数量输入有误 (0-${maxLimit})！`);
            input.classList.add('error'); input.value = 0; input.focus(); return null;
        }
        return val;
    }

    function validateRangeInput(id, name) {
        const input = document.getElementById(id);
        const val = parseInt(input.value);
        input.classList.remove('error');
        if (isNaN(val) || val < 100 || val > 20000) {
            alert(`【参数错误】\n${name} 的探测半径必须在 100m 到 20000m 之间！`);
            input.classList.add('error'); input.value = 3000; input.focus(); return null;
        }
        return val;
    }

    function onStartSimulation(mode) {
        const boxes = document.querySelectorAll('.config-box');
        if (boxes.length === 0) { alert("至少需要 1 组舰队！"); return; }
        let tempConfigs = []; let usedColors = new Set();
        for (let box of boxes) {
            const id = box.getAttribute('data-id');
            const color = document.getElementById(`inp-color-${id}`).value;
            if (usedColors.has(color)) { alert(`【颜色冲突】\n颜色 ${FLEET_COLORS[color].name} 已被使用！`); return; }
            usedColors.add(color);
            const commInput = document.getElementById(`inp-comm-dist-${id}`);
            let commDist = parseInt(commInput.value);
            if (isNaN(commDist) || commDist < 1000 || commDist > 100000) { alert("水声通信距离错误！"); commInput.classList.add('error'); return; }
            commInput.classList.remove('error');

            const c = validateInput(`inp-carrier-${id}`, '航母', 2); if (c === null) return;
            const w = validateInput(`inp-warship-${id}`, '驱逐舰', 5); if (w === null) return;
            const s = validateInput(`inp-submarine-${id}`, '潜艇', 5); if (s === null) return;
            const a = validateInput(`inp-aircraft-${id}`, '反潜机', 3); if (a === null) return;
            const so = validateInput(`inp-sonar-${id}`, '声呐浮标', 10); if (so === null) return;

            if ((c + w + s + a + so) <= 0) {
                alert(`【配置错误】\n舰队组 #${parseInt(id) + 1} (${FLEET_COLORS[color].name}) 未配置任何载具！\n请至少添加 1 个单位。`);
                return;
            }

            const cr = validateRangeInput(`inp-carrier-r-${id}`, '航母'); if (cr === null) return;
            const wr = validateRangeInput(`inp-warship-r-${id}`, '驱逐舰'); if (wr === null) return;
            const sr = validateRangeInput(`inp-submarine-r-${id}`, '潜艇'); if (sr === null) return;
            const ar = validateRangeInput(`inp-aircraft-r-${id}`, '反潜机'); if (ar === null) return;
            const sor = validateRangeInput(`inp-sonar-r-${id}`, '声呐浮标'); if (sor === null) return;

            tempConfigs.push({
                fleetId: tempConfigs.length, colorKey: color,name: FLEET_COLORS[color].name, commRange: commDist * UNIT_SCALE,
                units: { carrier: { count: c, radius: cr }, warship: { count: w, radius: wr }, submarine: { count: s, radius: sr }, aircraft: { count: a, radius: ar }, sonar: { count: so, radius: sor } }
            });
        }
        fleetConfigs = tempConfigs;
        currentObserverFleetId = 0;
        simulationMode = mode;

        const configPanel = document.getElementById('configPanel');
        configPanel.style.transform = 'translateY(-100%)'; configPanel.style.opacity = '0';
        setTimeout(() => { configPanel.style.display = 'none'; init(); }, 500);
    }

    function createWaveTexture() {
        const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 64;
        const ctx = canvas.getContext('2d'); ctx.clearRect(0,0,128,64);
        ctx.beginPath(); ctx.moveTo(0, 32);
        for(let i=0; i<=128; i++) { const y = 32 + 20 * Math.sin((i / 128) * 2 * Math.PI); ctx.lineTo(i, y); }
        ctx.strokeStyle = '#d500f9'; ctx.lineWidth = 10; ctx.shadowBlur = 20; ctx.shadowColor = '#ea80fc'; ctx.stroke();
        return canvas.toDataURL();
    }

    // --- 剧本管理与校验模块 ---

    // 严格校验剧本规范性函数
    function validateScenario(json) {
        const err = (msg) => ({ valid: false, error: msg });

        // Root 检查
        if (!json || typeof json !== 'object') return err("文件格式错误：必须是 JSON 对象");

        // Meta 检查
        if (!json.meta) return err("缺少根节点 'meta' 信息");
        if (!json.meta.scenarioName) return err("meta 中缺少 'scenarioName'");

        // Fleets 检查
        if (!json.fleets || !Array.isArray(json.fleets)) return err("缺少根节点 'fleets' 或不是数组");
        if (json.fleets.length === 0) return err("'fleets' 数组不能为空，至少包含一个舰队");

        // 遍历 Fleet
        for (let fIdx = 0; fIdx < json.fleets.length; fIdx++) {
            const fleet = json.fleets[fIdx];
            const fleetRef = `Fleet[索引${fIdx}]`;

            if (!fleet.name) return err(`${fleetRef}: 缺少 'name'`);
            if (!fleet.units || !Array.isArray(fleet.units)) return err(`${fleetRef}: 缺少 'units' 数组`);
            if (fleet.units.length === 0) return err(`${fleetRef}: 'units' 数组为空`);

            // 遍历 Unit
            for (let uIdx = 0; uIdx < fleet.units.length; uIdx++) {
                const unit = fleet.units[uIdx];
                const unitRef = `${fleetRef} Unit[索引${uIdx}, ID:${unit.id || '未知'}]`;

                if (!unit.id) return err(`${unitRef}: 缺少 'id'`);
                if (!unit.type) return err(`${unitRef}: 缺少 'type'`);

                // 类型检查
                const validTypes = ['carrier', 'warship', 'submarine', 'aircraft', 'sonar'];
                if (!validTypes.includes(unit.type)) return err(`${unitRef}: 'type' 值无效 (${unit.type})，允许值: ${validTypes.join(', ')}`);

                // Keyframes 检查
                if (!unit.keyframes || !Array.isArray(unit.keyframes)) return err(`${unitRef}: 缺少 'keyframes' 数组`);
                if (unit.keyframes.length < 1) return err(`${unitRef}: 'keyframes' 至少需要包含 1 帧`);

                // 遍历 Keyframe
                for (let kIdx = 0; kIdx < unit.keyframes.length; kIdx++) {
                    const kf = unit.keyframes[kIdx];
                    const kfRef = `${unitRef} Keyframe[索引${kIdx}]`;

                    if (!Array.isArray(kf) || kf.length < 4) return err(`${kfRef}: 格式错误，必须为 [时间字符串, x, y, z]`);

                    // 时间格式校验
                    const timeStr = kf[0];
                    const timestamp = new Date(timeStr).getTime();
                    if (isNaN(timestamp)) return err(`${kfRef}: 时间字符串无效 ("${timeStr}")`);

                    // 坐标数字校验
                    if (typeof kf[1] !== 'number' || typeof kf[2] !== 'number' || typeof kf[3] !== 'number') {
                        return err(`${kfRef}: 坐标值必须为数字`);
                    }
                }
            }
        }

        return { valid: true };
    }

    // 触发故事模式 -> 打开模态框
    function triggerStoryUpload() {
        const modal = document.getElementById('scenarioModal');
        modal.style.display = 'flex';
        fetchScenarioList(); // 打开时拉取列表

        // 清空之前的错误信息
        document.getElementById('validationError').style.display = 'none';
        document.getElementById('validationError').innerText = '';
    }

    function closeScenarioModal() {
        document.getElementById('scenarioModal').style.display = 'none';
    }

    // 拉取服务器剧本列表
    function fetchScenarioList() {
        const container = document.getElementById('serverScenarioList');
        container.innerHTML = '<div class="loading-list">正在加载剧本列表...</div>';

        // 假设 list.json 在 scenarios/ 目录下，或者根目录下
        // 实际上线时应改为 fetch('scenarios/list.json')
        fetch('scenarios/list.json') // 这里根据实际路径调整，如果 list.json 在根目录
            .then(response => {
                if (!response.ok) throw new Error("无法连接到剧本服务器");
                return response.json();
            })
            .then(data => {
                renderScenarioList(data);
            })
            .catch(err => {
                container.innerHTML = `<div class="loading-list" style="color:#ff4081">加载失败: ${err.message}<br>请检查 list.json 是否存在</div>`;
            });
    }

    function renderScenarioList(list) {
        const container = document.getElementById('serverScenarioList');
        container.innerHTML = '';

        if (!list || list.length === 0) {
            container.innerHTML = '<div class="loading-list">暂无可用剧本</div>';
            return;
        }

        list.forEach(item => {
            const el = document.createElement('div');
            el.className = 'scenario-item';
            el.onclick = () => loadServerScenario('scenarios/' + item.filename);
            el.innerHTML = `
                <div class="s-name">${item.name}</div>
                <div class="s-desc">${item.description}</div>
                <div class="s-meta">📄 ${item.filename}</div>
            `;
            container.appendChild(el);
        });
    }

    // 加载并校验服务器剧本
    function loadServerScenario(filename) {
        const errorBox = document.getElementById('validationError');
        errorBox.style.display = 'none';

        // 假设剧本文件与 HTML 同级，或者在 scenarios/ 文件夹下
        // 如果文件名为 mission_02.json，尝试 fetch mission_02.json
        // 建议加上路径前缀，例如： `fetch(filename)` 或 `fetch('scenarios/' + filename)`
        // 这里直接 fetch filename
        fetch(filename)
            .then(res => {
                if(!res.ok) throw new Error(`文件 ${filename} 下载失败`);
                return res.json();
            })
            .then(json => {
                processLoadedScenario(json);
            })
            .catch(err => {
                showValidationError(`服务器加载错误: ${err.message}`);
            });
    }

    // 修改：处理本地文件上传
    function handleStoryFile(input) {
        const file = input.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const json = JSON.parse(e.target.result);
                processLoadedScenario(json);
            } catch (err) {
                showValidationError(`JSON 解析失败: ${err.message}`);
            }
        };
        reader.readAsText(file);
        input.value = ''; // 允许重复上传
    }

    // 通用处理逻辑：校验 -> 初始化
    function processLoadedScenario(json) {
        const result = validateScenario(json);

        if (!result.valid) {
            showValidationError(`❌ 剧本校验未通过：\n${result.error}`);
            // 播放一个报警音效（可选）
            // new Audio('alert.mp3').play().catch(()=>{});
            return;
        }

        // 校验通过，关闭模态框并开始
        closeScenarioModal();
        alert(`✅ 校验通过！\n剧本: ${json.meta.scenarioName}\n即将开始演示...`);
        initStoryMode(json);
    }

    function showValidationError(msg) {
        const box = document.getElementById('validationError');
        box.innerText = msg;
        box.style.display = 'block';
    }

    // 初始化故事模式
    // 修改 initStoryMode 函数中的 parsing 逻辑
    function initStoryMode(scenario) {
        isStoryMode = true;
        fleetConfigs = [];

        let minTime = Infinity;
        let maxTime = -Infinity;

        if (scenario.fleets && Array.isArray(scenario.fleets)) {
            scenario.fleets.forEach((fConfig, idx) => {
                const colorKey = fConfig.color || (['red', 'blue', 'green'][idx % 3]);

                // --- 修改点：优先使用 JSON 中的舰队名称，如果没有则使用默认 ---
                const defaultName = FLEET_COLORS[colorKey] ? FLEET_COLORS[colorKey].name : `舰队 ${idx+1}`;
                const fleetName = fConfig.name || defaultName;

                const fleetObj = {
                    fleetId: fConfig.fleetId !== undefined ? fConfig.fleetId : idx,
                    name: fleetName, // 新增：存储自定义舰队名
                    colorKey: colorKey,
                    commRange: (fConfig.commRange || 30000) * UNIT_SCALE,
                    unitsData: fConfig.units || []
                };

                // ... (原有时间计算逻辑保持不变) ...
                fleetObj.unitsData.forEach(unit => {
                    if (unit.keyframes && unit.keyframes.length > 0) {
                        unit.keyframes.forEach(kf => {
                            const t = new Date(kf[0]).getTime();
                            if (t < minTime) minTime = t;
                            if (t > maxTime) maxTime = t;
                        });
                    }
                });

                fleetConfigs.push(fleetObj);
            });
        }

        if (minTime === Infinity) { alert("剧本中未包含有效的时间关键帧！"); return; }

        globalStartTime = minTime;
        globalEndTime = maxTime;
        storyDuration = globalEndTime - globalStartTime;

        simulationMode = 'story';
        const configPanel = document.getElementById('configPanel');
        configPanel.style.transform = 'translateY(-100%)';
        configPanel.style.opacity = '0';
        setTimeout(() => {
            configPanel.style.display = 'none';
            initStoryScene();
        }, 500);
    }

    // 故事模式专用的场景初始化（替代 init）
    function initStoryScene() {
        dataModel = new ht.DataModel();
        graph3d = new ht.graph3d.Graph3dView(dataModel);
        graph3d.addToDOM(document.getElementById('graph3d'));

        graph3d.setGridVisible(false);
        graph3d.setFar(500000 * UNIT_SCALE);
        graph3d.setNear(10 * UNIT_SCALE);
        graph3d.setEye([0, 200 * UNIT_SCALE, 400 * UNIT_SCALE]);
        graph3d.setCenter([0, 0, 0]);
        graph3d.setZoomable(false);

        document.getElementById('timeScaleDisplay').innerText = globalTimeScale + "x";

        ht.Default.setImage('waterTexture', createWaterTexture());
        ht.Default.setImage('sandTexture', createSandTexture());
        ht.Default.setImage('commWave', createWaveTexture());

        createEnvironment();
        createIsland();
        createSonarRangeNode();
        createTrajectoryNodes();

        // 核心：创建故事实体
        createStoryFleets();

        initObserverSelect();
        initVehiclePanel();
        setupInteraction();
        initKeyboardControl();
        initSelectionListener();

        document.getElementById('logContent').innerHTML = ''; // 清空 UI 日志
        resetDetectionState(); // 清空探测器内部记忆

        resetCameraToCurrentFleet();

        startGameLoop(); // 复用现有循环

        setTimeout(() => {
            const mask = document.getElementById('loadingMask');
            mask.style.opacity = 0;
            setTimeout(() => { mask.style.display = 'none'; }, 500);
        }, 1500);
    }

    function createIsland() {
        const islandModelPath = '/models/场景案例/写实中国地图_01/台湾.json';
        const islandImagePath = '/models/场景案例/写实中国地图_01/台湾.png';

        const island = new ht.Node();
        island.setName('Island');
        island.p3(0, 0, 0); // 世界中心

        island.s3(
            3000 * UNIT_SCALE,   // X
            150 * UNIT_SCALE,    // Y
            3000 * UNIT_SCALE    // Z
        );

        island.s({
            'shape3d': islandModelPath,
            'shape3d.image': islandImagePath,
            '3d.selectable': false,
            '3d.movable': false,
            '3d.visible': true
        });

        dataModel.add(island);
    }

    // 创建故事模式下的舰队和单位
    function createStoryFleets() {
        fleetConfigs.forEach(fleetCfg => {
            // 获取颜色信息
            const colorInfo = FLEET_COLORS[fleetCfg.colorKey];

            // 混合 Info 对象（保留颜色但使用剧本中的舰队名）
            const mixedInfo = {
                hex: colorInfo.hex,
                label: colorInfo.label,
                name: fleetCfg.name
            };

            fleetCfg.unitsData.forEach((unitData, index) => {
                const type = unitData.type || 'warship';

                // 🔧 优化：从配置表获取单位参数
                const unitConfig = UNIT_MODEL_CONFIG[type];

                if (!unitConfig) {
                    console.error(`❌ 未知的单位类型: ${type}`);
                    return;  // 跳过这个单位
                }

                // 🔧 处理关键帧
                const processedKeyframes = unitData.keyframes.map(kf => ({
                    t: new Date(kf[0]).getTime(),
                    x: kf[1] * UNIT_SCALE,
                    y: kf[2] * UNIT_SCALE,
                    z: kf[3] * UNIT_SCALE
                })).sort((a, b) => a.t - b.t);

                // 🔧 计算起始位置
                const startPos = processedKeyframes.length > 0 ? {
                    x: processedKeyframes[0].x,
                    y: processedKeyframes[0].y,
                    z: processedKeyframes[0].z
                } : {
                    x: 0,
                    y: unitConfig.y * UNIT_SCALE,
                    z: 0
                };

                // 🔧 简化：直接使用配置表构建 config
                const config = {
                    // 优先使用 JSON 中的 ID 和名称
                    id: unitData.id || `${unitConfig.category}-${index}`,
                    name: unitData.name || `${unitConfig.category}-${index}`,

                    // 从配置表获取基础参数
                    type: type,
                    category: unitConfig.category,
                    model: unitConfig.model || unitConfig.models?.default,  // 兼容两种格式
                    image: unitConfig.image,

                    // 尺寸（从配置表）
                    scale: [
                        unitConfig.scale[0] * UNIT_SCALE,
                        unitConfig.scale[1] * UNIT_SCALE,
                        unitConfig.scale[2] * UNIT_SCALE
                    ],

                    // 位置和速度
                    y: startPos.y,
                    baseSpeed: unitConfig.baseSpeed || 1,

                    // 半径
                    radius: (unitData.radius || unitConfig.collisionRadius) * UNIT_SCALE,
                    detectionRadius: unitData.detectionRadius || 3000,

                    // 朝向（从配置表获取）
                    lookDirection: unitConfig.lookDirection,

                    // 高度范围
                    minY: typeof unitConfig.defaults?.minY === 'string'
                        ? eval(unitConfig.defaults.minY)
                        : (unitConfig.minY || -1000 * UNIT_SCALE),
                    maxY: typeof unitConfig.defaults?.maxY === 'string'
                        ? eval(unitConfig.defaults.maxY)
                        : (unitConfig.maxY || 1000 * UNIT_SCALE)
                };

                // 调用创建函数
                createShipStoryVariant(
                    config,
                    index,
                    fleetCfg.fleetId,
                    mixedInfo,
                    fleetCfg.commRange,
                    startPos,
                    processedKeyframes
                );
            });
        });
    }

    // createShip 的变体，专门用于故事模式，为了不破坏原有的 createShip 逻辑，这里单独封装
    // 实际上复用 createShip 稍微修改一下会更干净，但为了"不省略增改内容"，我将展示如何修改 createShip 或增加一个变体。
    // 既然要求"增改"，我直接在原 createShip 基础上增加参数处理逻辑可能有点乱，这里新增一个函数：

    function createShipStoryVariant(config, index, fleetId, colorInfo, commRange, startPos, keyframes) {
        let ship = new ht.Node();
        ship.setName(config.name);
        ship.setTag(config.id);

        ship.s3(config.scale);

        // --- 修正点 1: 初始位置计算 ---
        // 虽然这里设为 startPos (第一帧)，但如果当前 globalStartTime 处于中间，应该插值。
        // 不过由于 globalStartTime 取自所有帧的最小值，通常等于某个单位的第一帧时间。
        // 为确保万无一失，我们稍后会在 updateShipStoryPosition(ship, 0) 中再次校准位置。
        ship.p3(startPos.x, startPos.y, startPos.z);

        setupShipModel(ship, config);

        ship.s({
            'label': `[${colorInfo.name}]\n${config.name}`,
            'label.position': 20, 'label.offset.y': 5 * UNIT_SCALE,
            'label.background': 'rgba(0,0,0,0.5)', 'label.color': colorInfo.hex,
            'label.font': '16px arial', 'label.visible': true, 'label.autorotate': true,
            '3d.movable': false, '3d.selectable': true,
            'select.color': colorInfo.hex, 'select.width': 3
        });

        // --- 修正点 2: 预计算初始状态 (isActive) ---
        // 判定 t=0 (即 globalStartTime) 时，该单位是否应该存在
        const startTime = keyframes.length > 0 ? keyframes[0].t : 0;
        const endTime = keyframes.length > 0 ? keyframes[keyframes.length - 1].t : 0;

        // 如果 剧本开始时间 落在该单位的时间范围内，则初始为 Active
        const isInitiallyActive = (globalStartTime >= startTime && globalStartTime <= endTime);

        // 设置初始可见性
        ship.s('3d.visible', isInitiallyActive);

        // --- 修正点 3: 预计算初始速度 (SpeedLabel) ---
        let initialSpeedLabel = "0 kt";
        if (keyframes.length > 1 && isInitiallyActive) {
            // 只有当单位处于活跃状态，且至少有两帧时，才计算初始速度
            // 我们假设初始速度等于第一段路径的速度
            const k1 = keyframes[0];
            const k2 = keyframes[1];

            // 计算距离 (m)
            const dx = (k2.x - k1.x) / UNIT_SCALE;
            const dy = (k2.y - k1.y) / UNIT_SCALE;
            const dz = (k2.z - k1.z) / UNIT_SCALE;
            const distM = Math.sqrt(dx*dx + dy*dy + dz*dz);

            // 计算时间 (s)
            const timeS = (k2.t - k1.t) / 1000;

            if (timeS > 0) {
                const speedMs = distM / timeS;
                const speedKt = (speedMs * 1.94384).toFixed(1);
                initialSpeedLabel = `${speedKt} kt`;
            }
        }

        ship.gameData = {
            id: config.id,
            fleetId: fleetId,
            fleetColor: colorInfo.hex,
            type: config.type, category: config.category,
            baseSpeed: 0, speed: 0,
            radius: config.radius,
            lookDirection: config.lookDirection,
            minY: config.minY, maxY: config.maxY,
            detectionRange: config.detectionRadius * UNIT_SCALE,
            commRange: commRange,
            lastFrameDetected: new Map(),

            storyKeyframes: keyframes,

            startTime: startTime,
            endTime: endTime,
            isActive: isInitiallyActive, // 使用预计算的值

            speedLabel: initialSpeedLabel, // 使用预计算的值

            historyPoints: [],
            targetHistory: [],
            isHostile: true,
            lastHistoryPos: { x: startPos.x, y: startPos.y, z: startPos.z },
            livePos: { x: startPos.x, y: startPos.y, z: startPos.z },

            target: keyframes.length > 1 ? {x: keyframes[1].x, y: keyframes[1].y, z: keyframes[1].z} : null
        };

        dataModel.add(ship);
        ships.push(ship);

        const historyLine = new ht.Polyline();
        historyLine.setName(`${config.id}_HistoryTrail`);
        historyLine.s({ 'shape.border.color': ship.gameData.fleetColor + '66', 'shape.border.width': 2, '3d.visible': false, '3d.movable': false, '3d.selectable': false, '3d.light': false });
        dataModel.add(historyLine);

        const projectedLine = new ht.Polyline();
        projectedLine.setName(`${config.id}_ProjectedTrail`);
        projectedLine.s({ 'shape.border.color': '#FF9800AA', 'shape.border.width': 1.5, 'shape.border.pattern': [8, 8], '3d.visible': false, '3d.movable': false, '3d.selectable': false, '3d.light': false });
        dataModel.add(projectedLine);

        trajectoryLines.set(ship.getId(), { historyNode: historyLine, projectedNode: projectedLine });
    }

    // 辅助函数：为了不破坏结构，建议将原 createShip 内部的模型加载代码提取出来，或者你在 createShipStoryVariant 中完整复制一遍。
    function setupShipModel(ship, config) {
        const unitConfig = UNIT_MODEL_CONFIG[config.type];

        if (!unitConfig) {
            console.error(`未知的单位类型: ${config.type}`);
            return;
        }

        // 🔧 声呐浮标特殊处理
        if (config.type === 'sonar') {
            console.log('🔍 声呐浮标使用特殊加载逻辑（故事模式）');

            ship.s({
                'shape3d': 'cube',
                'shape3d.color': '#003366',
                'shape3d.transparent': true,
                'shape3d.opacity': 0.5
            });

            ht.Default.getShape3dModel({
                modelType: "fbx",
                url: './models/Buoy/nbt_sonar.fbx',
                cube: true,
                center: true
            }, function(model) {
                console.log('✅ 声呐浮标模型加载成功（故事模式）');

                ship.s('shape3d', model);
                const scaleFactor = 30 / 100;
                ship.s3(
                    30 * scaleFactor * UNIT_SCALE,
                    15 * scaleFactor * UNIT_SCALE,
                    30 * scaleFactor * UNIT_SCALE
                );

                // ✅ 关键：设置旋转
                ship.setRotation(0, 0, Math.PI);  // 绕 Z 轴旋转 180 度
                ship.a('sonarRotationFixed', true);

                setTimeout(() => {
                    const animations = ship.getAnimationNames();
                    if (animations && animations.length > 0) {
                        ship.playAnimation(ship.getDefaultAnimationName() || animations[0], 1.0, 0, 'repeat');
                    }
                }, 300);
            }, function(error) {
                console.error('❌ 声呐浮标加载失败（故事模式）:', error);
            });
        } else {
            loadShipModel(ship, config.type, unitConfig);
        }
    }

    function init() {
        dataModel = new ht.DataModel();
        graph3d = new ht.graph3d.Graph3dView(dataModel);
        graph3d.addToDOM(document.getElementById('graph3d'));

        graph3d.setGridVisible(false);
        graph3d.setFar(500000 * UNIT_SCALE);
        graph3d.setNear(10 * UNIT_SCALE);
        graph3d.setEye([0, 200 * UNIT_SCALE, 400 * UNIT_SCALE]);
        graph3d.setCenter([0, 0, 0]);
        graph3d.setZoomable(false);

        document.getElementById('timeScaleDisplay').innerText = globalTimeScale + "x";

        ht.Default.setImage('waterTexture', createWaterTexture());
        ht.Default.setImage('sandTexture', createSandTexture());
        ht.Default.setImage('commWave', createWaveTexture());

        createEnvironment();
        createSonarRangeNode();
        createTrajectoryNodes();

        fleetConfigs.forEach(cfg => createFleet(cfg));

        initObserverSelect();
        initVehiclePanel();
        setupInteraction();
        initKeyboardControl();
        initSelectionListener();

        resetCameraToCurrentFleet();

        startGameLoop();

        setTimeout(() => {
            const mask = document.getElementById('loadingMask');
            mask.style.opacity = 0;
            setTimeout(() => { mask.style.display = 'none'; }, 500);
        }, 1500);
    }

    function createWaterTexture() {
        const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512;
        const ctx = canvas.getContext('2d'); ctx.fillStyle = '#66C8FF'; ctx.fillRect(0, 0, 512, 512);
        return canvas.toDataURL();
    }
    function createSandTexture() {
        const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512;
        const ctx = canvas.getContext('2d'); ctx.fillStyle = '#66C8FF'; ctx.fillRect(0, 0, 512, 512);
        for(let i=0; i<5000; i++) { ctx.fillStyle = Math.random() > 0.5 ? '#222233' : '#111122'; ctx.fillRect(Math.random()*512, Math.random()*512, 2, 2); }
        return canvas.toDataURL();
    }

    function createGridTexture() {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        ctx.clearRect(0, 0, size, size);

        ctx.strokeStyle = 'rgba(200, 200, 200, 0.5)';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, size, size);

        return canvas.toDataURL();
    }

    function createTrajectoryNodes() {
        historyVisualNode = new ht.Polyline();
        historyVisualNode.setName("HistoryTrajectory");
        historyVisualNode.s({
            'shape.border.color': 'rgba(200, 200, 200, 0.8)',
            'shape.border.width': 2,
            '3d.visible': false, '3d.movable': false, '3d.selectable': false, '3d.light': false
        });
        dataModel.add(historyVisualNode);

        projectedVisualNode = new ht.Polyline();
        projectedVisualNode.setName("ProjectedTrajectory");
        projectedVisualNode.s({
            'shape.border.color': '#FF9800',
            'shape.border.width': 3, 'shape.border.pattern': [10, 10],
            '3d.visible': false, '3d.movable': false, '3d.selectable': false, '3d.light': false
        });
        dataModel.add(projectedVisualNode);
    }

    function updateDynamicSonarModel(radius, cutoffY) {
        const vs = []; const is = []; const stacks = 30; const slices = 40;
        const ratio = cutoffY / radius; const maxH = 0.5 * ratio;
        let startPhi = 0;
        if (maxH < 0.5 && maxH > -0.5) { startPhi = Math.acos(maxH / 0.5); }
        else if (maxH >= 0.5) { startPhi = 0; } else { startPhi = Math.PI; }
        const finalVs = []; const finalIs = [];
        finalVs.push(0, maxH, 0);
        for (let i = 0; i <= stacks; i++) {
            const currentPhi = startPhi + (Math.PI - startPhi) * i / stacks;
            const y = 0.5 * Math.cos(currentPhi); const r = 0.5 * Math.sin(currentPhi);
            for (let j = 0; j <= slices; j++) {
                const theta = 2 * Math.PI * j / slices;
                finalVs.push(r * Math.cos(theta), y, r * Math.sin(theta));
            }
        }
        for (let j = 0; j < slices; j++) { finalIs.push(0, j + 2, j + 1); }
        for (let i = 0; i < stacks; i++) {
            for (let j = 0; j < slices; j++) {
                const row1 = 1 + i * (slices + 1); const row2 = row1 + (slices + 1);
                const p1 = row1 + j; const p2 = row2 + j; const p3 = row1 + j + 1; const p4 = row2 + j + 1;
                finalIs.push(p1, p4, p3); finalIs.push(p1, p2, p4);
            }
        }
        ht.Default.setShape3dModel('dynamic-sonar-sphere', { vs: finalVs, is: finalIs });
    }

    function initObserverSelect() {
        const select = document.getElementById('observerFleetSelect');
        select.innerHTML = '';
        fleetConfigs.forEach(f => {
            const opt = document.createElement('option');
            opt.value = f.fleetId;
            // --- 修改点：直接使用 fleetConfigs 中的 name (已在 initStoryMode 中处理过) ---
            // 原代码: opt.innerText = `${FLEET_COLORS[f.colorKey].label} ${FLEET_COLORS[f.colorKey].name}`;
            opt.innerText = `${FLEET_COLORS[f.colorKey].label} ${f.name}`;
            select.appendChild(opt);
        });
        select.value = currentObserverFleetId;
    }

    window.changeObserverFleet = function(val) {
        currentObserverFleetId = parseInt(val);
        initVehiclePanel();
        filterLogsByTime(currentRenderTime); // 更新时也应用时间过滤
        document.getElementById('fleetStatus').innerText = '正常巡航';
        resetCameraToCurrentFleet();
    };

    function resetCameraToCurrentFleet() {
        // 重置敌我标识
        for(var i=0;i<ships.length;i++){
            ships[i].gameData.isHostile = true;
        }

        // 筛选当前观察舰队的船只
        const myShips = ships.filter(s => s.gameData.fleetId === currentObserverFleetId);

        if (myShips.length > 0) {
            for(var i=0;i<myShips.length;i++){
                myShips[i].gameData.isHostile = false;
            }

            // --- 修改点：优先寻找当前“已激活”的船只进行聚焦 ---
            let targetShip = null;

            if (isStoryMode) {
                // 在故事模式下,查找第一个 active 的单位
                targetShip = myShips.find(s => s.gameData.isActive);

                if (!targetShip) {
                    // ✅ 修改:如果没找到活跃单位,清空选中但保持当前视角
                    dataModel.getSelectionModel().clearSelection();
                    selectedShip = null;
                    updateCombinedPanel(null);

                    // 不强制移动相机,保持用户当前视角
                    // 用户可能正在查看场景的其他部分
                    console.log(`[舰队切换] 当前时刻 ${formatSimTime(currentRenderTime)} 该舰队暂无活跃单位`);
                    return;
                }
            } else {
                // 普通模式默认选第一个
                targetShip = myShips[0];
            }

            stopFollowing(); // 停止之前的跟随

            if (targetShip) {
                // 如果找到了活跃单位，选中并聚焦
                focusOnShipInstant(targetShip);
                dataModel.getSelectionModel().setSelection(targetShip);
            }
        } else {
            dataModel.getSelectionModel().clearSelection();
            selectedShip = null;
            updateCombinedPanel(null);
        }
    }

    function createSonarRangeNode() {
        sonarRangeNode = new ht.Node();
        sonarRangeNode.setName('SonarRangeVisualizer');
        sonarRangeNode.s({
            'shape3d': 'dynamic-sonar-sphere',
            'shape3d.color': 'rgba(255, 235, 59, 0.2)',
            'shape3d.transparent': true, 'shape3d.opacity': 0.2, 'shape3d.reverse.cull': true, 'shape3d.light': false,
            '3d.selectable': false, '3d.movable': false, '3d.visible': false
        });
        dataModel.add(sonarRangeNode);
    }

    function createFleet(config) {
        const units = config.units;
        const fleetId = config.fleetId;
        const colorInfo = FLEET_COLORS[config.colorKey];
        const commRange = config.commRange;

        // 🎯 简化：舰队编组位置计算
        let fleetDirX = 0, fleetDirZ = 1;
        let fleetRightX = 1, fleetRightZ = 0;
        let fleetStartX = 0, fleetStartZ = 0;
        let fleetTargetCenterX = 0, fleetTargetCenterZ = 0;

        if (simulationMode === 'formation') {
            const totalFleets = fleetConfigs.length;
            const fleetIndex = fleetConfigs.findIndex(f => f.fleetId === fleetId);

            const angleStep = (Math.PI * 2) / totalFleets;
            const myAngle = fleetIndex * angleStep;

            const R_SPAWN = 6000 * UNIT_SCALE;
            const R_DEST = 500 * UNIT_SCALE;

            fleetStartX = Math.cos(myAngle) * R_SPAWN;
            fleetStartZ = Math.sin(myAngle) * R_SPAWN;

            fleetTargetCenterX = Math.cos(myAngle) * R_DEST;
            fleetTargetCenterZ = Math.sin(myAngle) * R_DEST;

            const dirX = fleetTargetCenterX - fleetStartX;
            const dirZ = fleetTargetCenterZ - fleetStartZ;
            const len = Math.sqrt(dirX * dirX + dirZ * dirZ);

            if (len > 0) {
                fleetDirX = dirX / len;
                fleetDirZ = dirZ / len;
                fleetRightX = -fleetDirZ;
                fleetRightZ = fleetDirX;
            }
        }

        // 🎯 简化：统一遍历配置表
        Object.keys(UNIT_MODEL_CONFIG).forEach(unitType => {
            const unitConfig = UNIT_MODEL_CONFIG[unitType];
            const unitInfo = units[unitType];

            if (!unitInfo || unitInfo.count === 0) return;

            for (let i = 0; i < unitInfo.count; i++) {
                let posOverride = null;
                let targetOverride = null;

                if (simulationMode === 'formation') {
                    if (unitType === 'sonar') {
                        // 声呐浮标：随机分布在中心
                        const r = Math.random() * 50 * UNIT_SCALE;
                        const theta = Math.random() * Math.PI * 2;
                        posOverride = {
                            x: r * Math.cos(theta),
                            y: unitConfig.y * UNIT_SCALE,
                            z: r * Math.sin(theta)
                        };
                    } else {
                        // 其他单位：编队位置计算
                        let localOffsetX = 0;
                        let localOffsetZ = 0;
                        let offsetY = unitConfig.y * UNIT_SCALE;

                        // 🎯 简化：根据类型计算编队偏移
                        switch(unitType) {
                            case 'carrier':
                                localOffsetX = 0;
                                localOffsetZ = -i * (800 * UNIT_SCALE);
                                break;
                            case 'warship':
                                const wsside = (i % 2 === 0) ? -1 : 1;
                                const wsrow = Math.floor(i / 2);
                                localOffsetX = wsside * 400 * UNIT_SCALE;
                                localOffsetZ = -wsrow * (500 * UNIT_SCALE);
                                break;
                            case 'submarine':
                                const subside = (i % 2 === 0) ? -1 : 1;
                                const subrow = Math.floor(i / 2);
                                localOffsetX = subside * 600 * UNIT_SCALE;
                                localOffsetZ = -subrow * (310 * UNIT_SCALE);
                                break;
                            case 'aircraft':
                                const spread = 500 * UNIT_SCALE;
                                const startLeft = -((unitInfo.count - 1) * spread) / 2;
                                localOffsetX = startLeft + i * spread;
                                localOffsetZ = 0;
                                offsetY = 400 * UNIT_SCALE;
                                break;
                        }

                        const finalStartX = fleetStartX + (fleetRightX * localOffsetX) + (fleetDirX * localOffsetZ);
                        const finalStartZ = fleetStartZ + (fleetRightZ * localOffsetX) + (fleetDirZ * localOffsetZ);
                        const finalTargetX = fleetTargetCenterX + (fleetRightX * localOffsetX) + (fleetDirZ * localOffsetZ);
                        const finalTargetZ = fleetTargetCenterZ + (fleetRightZ * localOffsetX) + (fleetDirZ * localOffsetZ);

                        posOverride = { x: finalStartX, y: offsetY, z: finalStartZ };
                        targetOverride = { x: finalTargetX, y: offsetY, z: finalTargetZ };
                    }
                }

                // 🎯 调用简化后的 createShip
                createShip(unitType, i, fleetId, colorInfo, commRange, unitInfo.radius, posOverride, targetOverride);
            }
        });
    }

    function createShip(unitType, index, fleetId, colorInfo, commRange, detectionRadius, posOverride = null, targetOverride = null) {
        const config = UNIT_MODEL_CONFIG[unitType];

        // 🔧 新增：中文类型映射
        const typeNameMap = {
            'carrier': '航母',
            'warship': '驱逐舰',
            'submarine': '潜艇',
            'aircraft': '反潜机',
            'sonar': '声呐浮标'
        };

        // 创建节点
        let ship = new ht.Node();
        // ship.setName(`${colorInfo.label} ${unitType}-${index + 1}`);
        const chineseName = `${typeNameMap[unitType] || unitType}-${index + 1}`;
        ship.setName(chineseName);  // ✅ 现在是 "航母-1"

        // 计算尺寸
        const scale = [
            config.scale[0] * UNIT_SCALE,
            config.scale[1] * UNIT_SCALE,
            config.scale[2] * UNIT_SCALE
        ];
        ship.s3(scale);

        // 计算位置
        const minY = config.category === 'underwater' ? SUB_MIN_Y :
            config.category === 'air' ? AIR_MIN_Y :
                config.y * UNIT_SCALE;
        const maxY = config.category === 'underwater' ? SUB_MAX_Y :
            config.category === 'air' ? AIR_MAX_Y :
                config.y * UNIT_SCALE;

        let pos = posOverride || getRandomPosition(config.y * UNIT_SCALE, minY, maxY);
        ship.p3(pos.x, pos.y, pos.z);

        // 🔧 根据加载类型设置模型
        // 🔧 声呐浮标特殊处理（临时硬编码方案）
        // 🔧 声呐浮标特殊处理
        if (unitType === 'sonar') {
            console.log('🔍 声呐浮标使用特殊加载逻辑（随机/编队模式）');

            ship.s({
                'shape3d': 'cube',
                'shape3d.color': '#003366',
                'shape3d.transparent': true,
                'shape3d.opacity': 0.5
            });

            ht.Default.getShape3dModel({
                modelType: "fbx",
                url: './models/Buoy/nbt_sonar.fbx',
                cube: true,
                center: true
            }, function(model) {
                console.log('✅ 声呐浮标模型加载成功（随机/编队模式）');

                ship.s('shape3d', model);
                const scaleFactor = 30 / 100;
                ship.s3(
                    30 * scaleFactor * UNIT_SCALE,
                    15 * scaleFactor * UNIT_SCALE,
                    30 * scaleFactor * UNIT_SCALE
                );

                // ✅ 关键：设置旋转
                ship.setRotation(0, 0, Math.PI);  // 绕 Z 轴旋转 180 度
                ship.a('sonarRotationFixed', true);

                setTimeout(() => {
                    const animations = ship.getAnimationNames();
                    if (animations && animations.length > 0) {
                        ship.playAnimation(ship.getDefaultAnimationName() || animations[0], 1.0, 0, 'repeat');
                    }
                }, 300);
            }, function(error) {
                console.error('❌ 声呐浮标加载失败（随机/编队模式）:', error);
            });
        } else {
            loadShipModel(ship, unitType, config);
        }

        // 速度计算
        let speedLabel = "";
        let initialSpeed = 0;
        if (config.baseSpeed === 0) {
            speedLabel = "静止";
            initialSpeed = 0;
        } else if (unitType === 'aircraft') {
            speedLabel = `${config.baseSpeed} km/h`;
            initialSpeed = calculateSpeedFromKph(config.baseSpeed);
        } else {
            speedLabel = `${config.baseSpeed} kt`;
            initialSpeed = calculateSpeedPerFrame(config.baseSpeed);
        }

        const realLen = config.scale[2];

        // 设置样式
        ship.s({
            'label': `${ship.getName()}\n(L:${realLen}m V:${speedLabel})`,
            'label.position': 20,
            'label.offset.y': 5 * UNIT_SCALE,
            'label.background': 'rgba(0,0,0,0.5)',
            'label.color': colorInfo.hex,
            'label.font': '16px arial',
            'label.visible': true,
            'label.autorotate': true,
            '3d.movable': false,
            '3d.selectable': true,
            'select.color': colorInfo.hex,
            'select.width': 3
        });

        // 目标点
        let targetPos = null;
        if (config.baseSpeed > 0) {
            targetPos = targetOverride || getRandomPosition(config.y * UNIT_SCALE, minY, maxY);
        }

        // 游戏数据
        ship.gameData = {
            fleetId: fleetId,
            fleetColor: colorInfo.hex,
            type: unitType,
            category: config.category,
            baseSpeed: config.baseSpeed,
            speed: initialSpeed,
            radius: config.collisionRadius * UNIT_SCALE,
            lookDirection: config.lookDirection,
            minY: minY,
            maxY: maxY,
            target: targetPos,
            speedLabel: speedLabel,
            baseScale: [...scale],
            baseHeight: config.y * UNIT_SCALE,
            detectionRange: detectionRadius * UNIT_SCALE,
            commRange: commRange,
            lastFrameDetected: new Map(),
            historyPoints: [],
            targetHistory: [],
            isHostile: true,
            lastHistoryPos: { x: pos.x, y: pos.y, z: pos.z },
            livePos: { x: pos.x, y: pos.y, z: pos.z }
        };

        // 初始历史点
        ship.gameData.historyPoints.push({ x: pos.x, y: pos.y, z: pos.z, t: 0 });
        if (targetPos) {
            ship.gameData.targetHistory.push({ t: 0, target: { x: targetPos.x, y: targetPos.y, z: targetPos.z } });
        }

        dataModel.add(ship);
        ships.push(ship);

        // 创建轨迹线
        const historyLine = new ht.Polyline();
        historyLine.setName(`${ship.getName()}_HistoryTrail`);
        historyLine.s({
            'shape.border.color': ship.gameData.fleetColor + '66',
            'shape.border.width': 2,
            '3d.visible': false,
            '3d.movable': false,
            '3d.selectable': false,
            '3d.light': false
        });
        dataModel.add(historyLine);

        const projectedLine = new ht.Polyline();
        projectedLine.setName(`${ship.getName()}_ProjectedTrail`);
        projectedLine.s({
            'shape.border.color': '#FF9800AA',
            'shape.border.width': 1.5,
            'shape.border.pattern': [8, 8],
            '3d.visible': false,
            '3d.movable': false,
            '3d.selectable': false,
            '3d.light': false
        });
        dataModel.add(projectedLine);

        trajectoryLines.set(ship.getId(), { historyNode: historyLine, projectedNode: projectedLine });
    }

    // 🔧 新增：统一的模型加载函数
    // 🔧 新增：统一的模型加载函数
    function loadShipModel(ship, unitType, config) {
        switch(config.loadType) {
            case 'direct':
                // 航母、驱逐舰：直接加载
                ship.s('shape3d', config.model);
                ship.s('shape3d.image', config.image);
                break;

            case 'fbx-json':
                // 潜艇：通过JSON配置加载FBX
                if (config.placeholder) {
                    ship.s({
                        'shape3d': config.placeholder.shape,
                        'shape3d.color': config.placeholder.color,
                        'shape3d.transparent': true,
                        'shape3d.opacity': 0.4
                    });
                }

                ship.s('shape3d', config.models.default);

                // 精确尺寸缩放
                const REAL_LENGTH_M = config.realDimensions.length;
                const REAL_WIDTH_M = config.realDimensions.width;
                const REAL_HEIGHT_M = config.realDimensions.height;
                const scaleFactor = REAL_LENGTH_M / 100;

                ship.s3(
                    REAL_WIDTH_M * scaleFactor * UNIT_SCALE,
                    REAL_HEIGHT_M * scaleFactor * UNIT_SCALE,
                    REAL_LENGTH_M * scaleFactor * UNIT_SCALE
                );

                console.log(`潜艇 ${ship.getName()} 模型加载完成`);
                break;

            case 'fbx':
                // 反潜机、浮标：FBX异步加载
                if (config.placeholder) {
                    ship.s({
                        'shape3d': config.placeholder.shape,
                        'shape3d.color': config.placeholder.color,
                        'shape3d.transparent': true,
                        'shape3d.opacity': 0.4
                    });
                }

                console.log(`🔍 开始加载 ${unitType} FBX模型:`, config.model);

                ht.Default.getShape3dModel({
                    modelType: "fbx",
                    url: config.model,
                    cube: true,
                    center: true
                }, function(model) {
                    console.log(`✅ ${unitType} 模型加载成功`);

                    ship.s('shape3d', model);

                    const scaleFactor = config.realScale / 100;
                    ship.s3(
                        config.scale[0] * scaleFactor * UNIT_SCALE,
                        config.scale[1] * scaleFactor * UNIT_SCALE,
                        config.scale[2] * scaleFactor * UNIT_SCALE
                    );

                    // ✅ 声呐浮标特殊旋转处理
                    if (unitType === 'sonar') {
                        ship.setRotation(0, 0, Math.PI);  // 只绕 Z 轴旋转 180 度
                        ship.a('sonarRotationFixed', true);  // 标记为固定旋转
                    }

                    // 播放动画
                    setTimeout(() => {
                        const animations = ship.getAnimationNames();
                        if (animations && animations.length > 0) {
                            ship.playAnimation(ship.getDefaultAnimationName() || animations[0], 1.0, 0, 'repeat');
                        }
                    }, 300);
                }, function(error) {
                    console.error(`❌ ${unitType} 模型加载失败:`, error);
                });
                break;
        }
    }

    function formatSimTime(ms) {
        if (ms < 0) ms = 0;

        // 新增：故事模式下显示绝对时间
        if (isStoryMode && globalStartTime > 0) {
            const currentAbsTime = globalStartTime + ms;
            const date = new Date(currentAbsTime);

            const Y = date.getFullYear();
            const M = (date.getMonth() + 1).toString().padStart(2, '0');
            const D = date.getDate().toString().padStart(2, '0');
            const h = date.getHours().toString().padStart(2, '0');
            const m = date.getMinutes().toString().padStart(2, '0');
            const s = date.getSeconds().toString().padStart(2, '0');

            return `${Y}-${M}-${D}\n${h}:${m}:${s}`; // 使用换行符优化显示
        }

        // 原有逻辑：显示相对时间
        const totalSeconds = Math.floor(ms / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        const pad = (n) => n < 10 ? '0' + n : n;
        return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
    }

    function logEvent(detector, targetName, action, dist, relation) {
        const logContent = document.getElementById('logContent');
        const timeStr = formatSimTime(currentRenderTime);
        const entry = document.createElement('div');
        entry.className = 'log-entry';
        entry.setAttribute('data-fleet-id', detector.gameData.fleetId);
        // 新增：记录时间戳，用于回放时过滤
        entry.setAttribute('data-timestamp', currentRenderTime);
        if (detector.gameData.fleetId !== currentObserverFleetId) { entry.style.display = 'none'; }
        const actionHtml = action === 'Found' ? `<span class="log-info">📡 发现</span>` : `<span class="log-warn">💨 丢失</span>`;
        const relationHtml = relation === 'hostile' ? `<span class="relation-foe">敌方</span>` : `<span class="relation-friend">友方</span>`;
        entry.innerHTML = `<span class="log-time">[${timeStr}]</span> <span class="log-detector">${detector.getName()}</span> ${actionHtml} ${relationHtml} <span class="log-target">${targetName}</span> (距: ${(dist/UNIT_SCALE).toFixed(0)}m)`;
        logContent.appendChild(entry);
        if (entry.style.display !== 'none') { logContent.scrollTop = logContent.scrollHeight; }
    }

    function filterLogsByTime(time) {
        const logContent = document.getElementById('logContent');
        const entries = logContent.getElementsByClassName('log-entry');
        for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            const timestamp = parseFloat(entry.getAttribute('data-timestamp'));
            const fleetId = parseInt(entry.getAttribute('data-fleet-id'));

            // 条件1: 时间必须早于当前时间
            const isTimeValid = !isNaN(timestamp) && timestamp <= time;

            // 条件2: 必须属于当前观察者舰队
            const isFleetValid = (fleetId === currentObserverFleetId);

            if (isTimeValid && isFleetValid) {
                entry.style.display = 'block';
            } else {
                entry.style.display = 'none';
            }
        }
    }

    function updateTargetMarkings(detector) {
        // 清除所有标记
        ships.forEach(ship => {
            const unitConfig = UNIT_MODEL_CONFIG[ship.gameData.type];

            if (ship.gameData.type === 'submarine' && unitConfig && unitConfig.models) {
                // 潜艇：恢复默认模型
                ship.s('shape3d', unitConfig.models.default);
            } else {
                // 其他单位：清除染色
                ship.s('shape3d.blend', null);
            }
        });

        if (!isTargetMarkEnabled || !detector) {
            return;
        }

        const dData = detector.gameData;
        const dPos = detector.p3();
        let dOriginX = dPos[0];
        let dOriginY = dPos[1];
        let dOriginZ = dPos[2];

        if (dData.category === 'surface' || dData.category === 'air') {
            dOriginY = 0;
        }

        ships.forEach(target => {
            if (detector === target) return;
            const tData = target.gameData;
            if (!['carrier', 'warship', 'submarine'].includes(tData.type)) return;

            const tPos = target.p3();
            let tTargetX = tPos[0];
            let tTargetY = tPos[1];
            let tTargetZ = tPos[2];

            if (tData.category === 'surface') tTargetY = 0;
            if ((dData.category === 'surface' || dData.category === 'air') && tTargetY > 0) return;

            const dist = Math.sqrt(
                (dOriginX - tTargetX)**2 +
                (dOriginY - tTargetY)**2 +
                (dOriginZ - tTargetZ)**2
            );

            if (dist <= dData.detectionRange) {
                const unitConfig = UNIT_MODEL_CONFIG[tData.type];

                if (dData.fleetId === tData.fleetId) {
                    // 友方标记
                    if (tData.type === 'submarine' && unitConfig && unitConfig.models) {
                        target.s('shape3d', unitConfig.models.green);
                    } else {
                        target.s('shape3d.blend', 'rgba(0, 255, 0, 0.7)');
                    }
                } else {
                    // 敌方标记
                    if (tData.type === 'submarine' && unitConfig && unitConfig.models) {
                        target.s('shape3d', unitConfig.models.red);
                    } else {
                        target.s('shape3d.blend', 'rgba(255, 0, 0, 0.7)');
                    }
                }
            }
        });
    }

    function updateDetectionSystem(isReplay = false) {
        //if (!isTargetMarkEnabled) { ships.forEach(ship => { ship.s('shape3d.blend', null); }); }
        if (!isTargetMarkEnabled) {
            ships.forEach(ship => {
                if('submarine' === (ship.gameData.type)){
                    ship.s('shape3d', "/models/模型库/submarine/submarine.json");
                } else {
                    ship.s('shape3d.blend', null);
                }
            });
        }


        ships.forEach(detector => {
            const dData = detector.gameData;

            // --- 修改点：如果探测者未激活，跳过 ---
            if (isStoryMode && !dData.isActive) return;

            const currentFrameDetected = new Map();
            const dPos = detector.p3();
            let dOriginX = dPos[0]; let dOriginY = dPos[1]; let dOriginZ = dPos[2];

            if (dData.category === 'surface' || dData.category === 'air') dOriginY = 0;

            ships.forEach(target => {
                if (detector === target) return;
                const tData = target.gameData;

                // --- 修改点：如果目标未激活，跳过（不可见 = 不可被探测） ---
                if (isStoryMode && !tData.isActive) return;

                if (!['carrier', 'warship', 'submarine'].includes(tData.type)) return;

                const tPos = target.p3();
                let tTargetX = tPos[0]; let tTargetY = tPos[1]; let tTargetZ = tPos[2];
                if (tData.category === 'surface') tTargetY = 0;
                if ((dData.category === 'surface' || dData.category === 'air') && tTargetY > 0) return;

                const dist = Math.sqrt((dOriginX - tTargetX)**2 + (dOriginY - tTargetY)**2 + (dOriginZ - tTargetZ)**2);

                if (dist <= dData.detectionRange) {
                    const relation = (dData.fleetId !== tData.fleetId) ? 'hostile' : 'friendly';
                    currentFrameDetected.set(target.getId(), { name: target.getName(), type: tData.type, dist: dist, relation: relation });
                }
            });

            // ... (日志逻辑保持不变) ...
            if (!isReplay) {
                currentFrameDetected.forEach((info, id) => {
                    if (!dData.lastFrameDetected.has(id)) { logEvent(detector, info.name, 'Found', info.dist, info.relation); }
                });

                dData.lastFrameDetected.forEach((val, id) => {
                    if (!currentFrameDetected.has(id)) { logEvent(detector, val.name, 'Lost', val.dist, val.relation); }
                });
            }

            dData.lastFrameDetected.clear();
            currentFrameDetected.forEach((val, id) => dData.lastFrameDetected.set(id, val));
        });

        if (selectedShip && isTargetMarkEnabled) { updateTargetMarkings(selectedShip); }
        if (selectedShip) updateCombinedPanel(selectedShip);
    }

    const CommSystem = {
        activeEdges: new Map(),
        isCapable: function(node) {
            if (!node || !node.gameData) return false;
            const t = node.gameData.type;
            return ['carrier', 'warship', 'submarine'].includes(t);
        },
        getMediumType: function(node) {
            const t = node.gameData.type;
            if (['carrier', 'warship'].includes(t)) return 'surface';
            if (t === 'submarine') return 'underwater';
            return 'none';
        },
        canCommunicate: function(nodeA, nodeB) {
            if (nodeA === nodeB) return false;
            if (!this.isCapable(nodeA) || !this.isCapable(nodeB)) return false;
            if (nodeA.gameData.fleetId !== nodeB.gameData.fleetId) return false;
            const dist = ht.Default.getDistance(nodeA.p3(), nodeB.p3());
            if (dist > nodeA.gameData.commRange) return false;
            const typeA = this.getMediumType(nodeA);
            const typeB = this.getMediumType(nodeB);
            if (typeA === 'surface' && typeB === 'surface') return false;
            return true;
        },
        update: function() {
            // 修复：总是先清除所有旧边，确保不会残留旧源节点的连接
            this.clearAllEdges();

            if (!selectedShip || !this.isCapable(selectedShip)) {
                return;
            }

            // 如果可视化未开启，直接返回
            if (!isCommVisualEnabled) {
                return;
            }

            const source = selectedShip;
            const myFleetId = source.gameData.fleetId;
            const validTargets = [];
            ships.forEach(target => {
                if (target === source) return;
                if (target.gameData.fleetId !== myFleetId) return;
                if (this.canCommunicate(source, target)) {
                    validTargets.push(target);
                    if (isCommVisualEnabled) {
                        if (!this.activeEdges.has(target.getId())) { this.createEdge(source, target); }
                    } else {
                        if (this.activeEdges.has(target.getId())) { this.removeEdge(target.getId()); }
                    }
                } else {
                    if (this.activeEdges.has(target.getId())) { this.removeEdge(target.getId()); }
                }
            });
            // 数据更新现已统一由 updateCombinedPanel 处理
            if (isCommVisualEnabled) {
                this.activeEdges.forEach(edge => {
                    const length = ht.Default.getDistance(edge.getSource().p3(), edge.getTarget().p3());
                    const repeatCount = Math.max(1, length / (10 * UNIT_SCALE));
                    edge.s('shape3d.uv.scale', [repeatCount, 1]);
                    let offset = edge.a('uv_offset') || 0;
                    offset -= 0.02 * globalTimeScale;
                    if(offset < -1000) offset = 0;
                    edge.a('uv_offset', offset);
                    edge.s('shape3d.uv.offset', [offset, 0]);
                });
            }
        },
        createEdge: function(source, target) {
            const edge = new ht.Edge(source, target);
            edge.s({
                'shape3d': 'cylinder', 'shape3d.image': 'commWave', 'shape3d.color': 'rgba(0,0,0,0)',
                'shape3d.transparent': true, 'shape3d.reverse.cull': true, 'edge.width': 6 * UNIT_SCALE,
                'edge.type': 'points', 'edge.target': target, 'edge.source': source
            });
            edge.a('uv_offset', 0);
            dataModel.add(edge);
            this.activeEdges.set(target.getId(), edge);
        },
        removeEdge: function(targetId) {
            const edge = this.activeEdges.get(targetId);
            if (edge) { dataModel.remove(edge); this.activeEdges.delete(targetId); }
        },
        clearAllEdges: function() {
            this.activeEdges.forEach(edge => dataModel.remove(edge));
            this.activeEdges.clear();
        }
    };

    function initVehiclePanel() {
        const listContainer = document.getElementById('vehicleList');
        listContainer.innerHTML = '';
        const myShips = ships.filter(s => s.gameData.fleetId === currentObserverFleetId);

        const emptyMsg = document.createElement('div');
        emptyMsg.id = 'vehicleListEmptyMsg';
        emptyMsg.style.padding = '20px';
        emptyMsg.style.textAlign = 'center';
        emptyMsg.style.color = '#888';
        emptyMsg.style.display = 'none';
        emptyMsg.innerText = '⏳ 当前时间段无活跃单位';
        listContainer.appendChild(emptyMsg);

        if (myShips.length === 0) {
            emptyMsg.style.display = 'block';
            emptyMsg.innerText = '该舰队无配置单位';
            return;
        }

        myShips.forEach(ship => {
            const data = ship.gameData;
            const item = document.createElement('div');
            item.className = 'vehicle-item';
            item.id = `v-item-${ship.getId()}`;

            if (isStoryMode && !data.isActive) {
                item.style.display = 'none';
            }

            item.style.borderLeftColor = data.fleetColor;

            const infoDiv = document.createElement('div');
            infoDiv.className = 'vehicle-info';

            // --- 修改点：给 vehicle-speed 增加 ID ---
            infoDiv.innerHTML = `<div><div class="vehicle-name" style="color:${data.fleetColor}">${ship.getName()}</div><div class="vehicle-type">${data.type.toUpperCase()}</div></div><div class="vehicle-stats"><div class="vehicle-speed" id="s-${ship.getId()}">${data.speedLabel}</div><div class="vehicle-height" id="h-${ship.getId()}">--</div></div>`;
            item.appendChild(infoDiv);

            const btnGroup = document.createElement('div'); btnGroup.className = 'btn-group';
            const fixedBtn = document.createElement('button');
            fixedBtn.className = 'v-btn btn-fixed';
            fixedBtn.innerText = '🎥 固定';
            fixedBtn.onclick = () => { stopFollowing(); moveToTacticalView(ship); dataModel.getSelectionModel().setSelection(ship); };
            const followBtn = document.createElement('button');
            followBtn.className = 'v-btn btn-follow';
            followBtn.id = `btn-follow-${ship.getId()}`;
            followBtn.innerText = '🚀 跟随';
            followBtn.onclick = () => { toggleFollow(ship, followBtn); dataModel.getSelectionModel().setSelection(ship); };
            btnGroup.appendChild(fixedBtn); btnGroup.appendChild(followBtn); item.appendChild(btnGroup);
            listContainer.appendChild(item);

            // 保存 DOM 引用
            ship.heightDOM = document.getElementById(`h-${ship.getId()}`);
            // --- 修改点：保存速度 DOM 引用 ---
            ship.speedDOM = document.getElementById(`s-${ship.getId()}`);
        });
    }

    function calculateSpeedPerFrame(knots) { return (knots * KNOT_TO_MS / FPS) * globalTimeScale * UNIT_SCALE; }
    function calculateSpeedFromKph(kph) { return (kph * KMH_TO_MS / FPS) * globalTimeScale * UNIT_SCALE; }
    function getRandomPosition(currentY, minY, maxY) {
        const x = (Math.random() - 0.5) * PATROL_RANGE * 2;
        const z = (Math.random() - 0.5) * PATROL_RANGE * 2;
        let y = currentY;
        if (minY !== undefined && maxY !== undefined && minY !== maxY) { y = minY + Math.random() * (maxY - minY); }
        return { x: x, y: y, z: z };
    }

    function focusOnShipInstant(node) {
        const pos = node.p3();
        let vx, vz;
        if (node.gameData.target) {
            let target = node.gameData.target;
            let dx = target.x - pos[0]; let dz = target.z - pos[2];
            const dist = Math.sqrt(dx * dx + dz * dz);
            vx = dist > 0 ? dx / dist : 0; vz = dist > 0 ? dz / dist : 1;
        } else { vx = 0; vz = 1; }
        const rx = vz; const rz = -vx;
        let forwardMultiplier = 2.0; let rightOffsetVal = 200 * UNIT_SCALE;
        if (node.getName().includes('反潜机')) { forwardMultiplier = 4.0; rightOffsetVal = -200 * UNIT_SCALE; }
        if (node.gameData.type === 'sonar') { forwardMultiplier = 10.0; rightOffsetVal = 20 * UNIT_SCALE; }
        const shipLength = node.s3()[2];
        const forwardOffset = Math.max(50 * UNIT_SCALE, shipLength * forwardMultiplier);
        const heightOffset = 100 * UNIT_SCALE;
        const camX = pos[0] + (vx * forwardOffset) + (rx * rightOffsetVal);
        const camZ = pos[2] + (vz * forwardOffset) + (rz * rightOffsetVal);
        const camY = pos[1] + heightOffset;
        graph3d.setEye([camX, camY, camZ]);
        graph3d.setCenter(pos);
    }

    window.togglePanel = function(btn, panelId) {
        const panel = document.getElementById(panelId);
        panel.classList.toggle('panel-collapsed');
        btn.innerHTML = panel.classList.contains('panel-collapsed') ? '▶' : '◀';
    };

    window.toggleLogPanel = function(btn) {
        const panel = document.getElementById('logPanel');
        panel.classList.toggle('panel-collapsed');
        btn.innerHTML = panel.classList.contains('panel-collapsed') ? '◀' : '▶';
    };

    // 全局播放/暂停控制
    window.toggleGlobalPlay = function() {
        isPaused = !isPaused;
        const btn = document.getElementById('mainPlayBtn');
        if (isPaused) {
            btn.innerText = "▶";
            btn.classList.add('paused');
        } else {
            btn.innerText = "⏸";
            btn.classList.remove('paused');
            lastFrameTimestamp = performance.now();
        }
    };

    window.changeSimulationSpeed = function(delta) {
        let newScale = globalTimeScale + delta;
        if (newScale < 1) newScale = 1;
        if (newScale > 10) newScale = 10;
        if (newScale === globalTimeScale) return;
        globalTimeScale = newScale;
        document.getElementById('timeScaleDisplay').innerText = globalTimeScale + "x";
        ships.forEach(ship => {
            const data = ship.gameData;
            if (data.baseSpeed > 0) {
                if (data.type === 'aircraft') data.speed = calculateSpeedFromKph(data.baseSpeed);
                else data.speed = calculateSpeedPerFrame(data.baseSpeed);
            }
        });
    };

    window.toggleSonarVisual = function(checkbox) {
        isSonarVisualEnabled = checkbox.checked;
        if (selectedShip && sonarRangeNode) {
            sonarRangeNode.s('3d.visible', isSonarVisualEnabled);
            if (isSonarVisualEnabled) {
                lastUpdateParams = { id: null };
                checkAndUpdateSonarModel(selectedShip);
            }
        }
    };

    window.toggleTargetMark = function(checkbox) {
        isTargetMarkEnabled = checkbox.checked;

        if (!isTargetMarkEnabled) {
            ships.forEach(ship => {
                if('submarine' === (ship.gameData.type)){
                    ship.s('shape3d', "/models/模型库/submarine/submarine.json");
                } else {
                    ship.s('shape3d.blend', null);
                }
            });
        } else {
            if (selectedShip) {
                updateTargetMarkings(selectedShip);
            }
        }
    };

    window.toggleWorldGrid = function(checkbox) {
        if (!worldGridNode) {
            ht.Default.setImage('gridTexture', createGridTexture());

            worldGridNode = new ht.Node();
            worldGridNode.setName('SeaGrid');

            worldGridNode.s3(WORLD_SIZE, 1, WORLD_SIZE);

            // 保持稍微抬高一点点，防止和海面重叠闪烁
            worldGridNode.p3(0, WATER_LEVEL + 0.1 * UNIT_SCALE, 0);

            const uvScale = WORLD_SIZE / (50 * UNIT_SCALE);

            worldGridNode.s({
                'shape3d': 'plane',

                'shape3d.image': 'gridTexture',
                'shape3d.uv.scale': [uvScale, uvScale],
                'shape3d.transparent': true,

                'shape3d.reverse.cull': false,

                '3d.movable': false,
                '3d.selectable': false,
                '3d.light': false,
                '3d.visible': false
            });

            dataModel.add(worldGridNode);
        }
        worldGridNode.s('3d.visible', checkbox.checked);
    };

    window.toggleCommVisual = function(checkbox) {
        isCommVisualEnabled = checkbox.checked;
        CommSystem.update();
    };

    window.changeTrajectoryMode = function(mode) {
        trajectoryDisplayMode = mode;
        updateTrajectoryVisuals();   // ← 立即刷新
    };

    window.changeModelScale = function(val) {
        const scale = parseInt(val);
        globalModelScale = scale;
        ships.forEach(ship => {
            const data = ship.gameData;
            const base = data.baseScale;
            if (base) {
                ship.s3(base[0] * scale, base[1] * scale, base[2] * scale);
                if (data.category === 'surface') {
                    const newHeight = data.baseHeight * scale;
                    const pos = ship.p3();
                    ship.p3(pos[0], newHeight, pos[2]);
                    data.minY = newHeight;
                    data.maxY = newHeight;
                    if (data.target) data.target.y = newHeight;
                }
            }
        });
    };

    // 新增：更新合并后的载具详细面板
    function updateCombinedPanel(ship) {
        const panel = document.getElementById('vehicleDetailPanel');

        // 如果 ship 为空，或者在故事模式下该 ship 未激活，则隐藏面板
        if (!ship || (isStoryMode && !ship.gameData.isActive)) {
            panel.style.display = 'none';
            return;
        }

        panel.style.display = 'flex';
        const data = ship.gameData;
        const pos = ship.p3();

        // 头部基础信息
        document.getElementById('vd-name').innerText = ship.getName();
        document.getElementById('vd-name').style.color = data.fleetColor;

        // --- 修复点：显示 gameData.id 而不是内部 ID ---
        // 原代码: document.getElementById('vd-id').innerText = `ID: ${ship.getId()}`;
        document.getElementById('vd-id').innerText = `ID: ${data.id || ship.getId()}`;

        document.getElementById('vd-pos').innerText = `(${ (pos[0]/UNIT_SCALE).toFixed(0) }, ${ (pos[1]/UNIT_SCALE).toFixed(0) }, ${ (pos[2]/UNIT_SCALE).toFixed(0) })`;

        let distStr = "--";
        let destStr = "--, --, --";
        let currentTarget = ship.gameData.displayTarget || data.target;

        if (currentTarget) {
            destStr = `(${ (currentTarget.x/UNIT_SCALE).toFixed(0) }, ${ (currentTarget.y/UNIT_SCALE).toFixed(0) }, ${ (currentTarget.z/UNIT_SCALE).toFixed(0) })`;
            const dx = currentTarget.x - pos[0];
            const dy = currentTarget.y - pos[1];
            const dz = currentTarget.z - pos[2];
            const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
            distStr = (dist/UNIT_SCALE).toFixed(0);
        }
        document.getElementById('vd-dest').innerText = destStr;
        document.getElementById('vd-dist').innerText = distStr;

        // 声呐列表更新
        document.getElementById('vd-sonar-range').innerText = (data.detectionRange / UNIT_SCALE).toFixed(0);
        const sonarListDiv = document.getElementById('vd-sonar-list');
        sonarListDiv.innerHTML = '';
        const detectedMap = data.lastFrameDetected;
        if (detectedMap.size === 0) {
            sonarListDiv.innerHTML = '<div style="text-align:center; color:#555; margin-top:10px;">-- 范围内无目标 --</div>';
        } else {
            detectedMap.forEach((info, id) => {
                const item = document.createElement('div');
                item.className = 'sonar-item';
                const distM = (info.dist / UNIT_SCALE).toFixed(0);
                const relationClass = info.relation === 'hostile' ? 'relation-foe' : 'relation-friend';
                const relationText = info.relation === 'hostile' ? '敌' : '友';
                item.innerHTML = `<div><span class="${relationClass}">${relationText}</span><span>${info.name}</span></div><span>${distM} m</span>`;
                sonarListDiv.appendChild(item);
            });
        }

        // 通信列表更新
        document.getElementById('vd-comm-range').innerText = (data.commRange / UNIT_SCALE).toFixed(0);
        const commListDiv = document.getElementById('vd-comm-list');
        commListDiv.innerHTML = '';

        if (!CommSystem.isCapable(ship)) {
            commListDiv.innerHTML = '<div style="text-align:center; color:#555; margin-top:10px;">-- 非通信节点 --</div>';
        } else {
            const myFleetId = data.fleetId;
            const validTargets = [];
            ships.forEach(target => {
                if (target === ship) return;
                if (target.gameData.fleetId !== myFleetId) return;
                // isActive 判断
                if (isStoryMode && !target.gameData.isActive) return;

                if (CommSystem.canCommunicate(ship, target)) { validTargets.push(target); }
            });

            if (validTargets.length === 0) {
                commListDiv.innerHTML = '<div style="text-align:center; color:#888; margin-top:10px;">-- 链路中断 --</div>';
            } else {
                validTargets.forEach(t => {
                    const dist = ht.Default.getDistance(pos, t.p3());
                    const item = document.createElement('div');
                    item.className = 'comm-item';
                    item.innerHTML = `<span>${t.getName()}</span> <span>${(dist / UNIT_SCALE).toFixed(0)} m</span>`;
                    commListDiv.appendChild(item);
                });
            }
        }
    }

    let lastUpdateParams = { id: null, y: null, radius: null };

    function checkAndUpdateSonarModel(ship) {
        if (!ship || !sonarRangeNode) return;
        const data = ship.gameData;
        const radius = data.detectionRange;
        const shipPos = ship.p3();
        const currentY = shipPos[1];
        let sphereY = currentY;
        if (data.category === 'surface' || data.category === 'air') { sphereY = 0; }
        sonarRangeNode.p3(shipPos[0], sphereY, shipPos[2]);
        let cutoffY = 0 - sphereY;
        if (lastUpdateParams.id === ship.getId() && Math.abs(lastUpdateParams.cutoffY - cutoffY) < 1 && lastUpdateParams.radius === radius) { return; }
        lastUpdateParams = { id: ship.getId(), cutoffY: cutoffY, radius: radius };
        updateDynamicSonarModel(radius, cutoffY);
        sonarRangeNode.s3(radius * 2, radius * 2, radius * 2);
    }


    // function updateTrajectoryVisuals() {
    //     // ... (清空逻辑不变) ...
    //     if (historyVisualNode) historyVisualNode.s('3d.visible', false);
    //     if (projectedVisualNode) projectedVisualNode.s('3d.visible', false);
    //
    //     trajectoryLines.forEach(trail => {
    //         if (trail.historyNode) trail.historyNode.s('3d.visible', false);
    //         if (trail.projectedNode) trail.projectedNode.s('3d.visible', false);
    //     });
    //
    //     if (trajectoryDisplayMode === 'none') { return; }
    //
    //     // 辅助函数：判断是否应该显示
    //     const shouldShow = (ship) => {
    //         if (isStoryMode && !ship.gameData.isActive) return false; // 不活跃则不显示
    //         return true;
    //     };
    //
    //     if (trajectoryDisplayMode === 'selected' && selectedShip) {
    //         if (!shouldShow(selectedShip)) return; // 如果选中了但消失了，不画轨迹
    //
    //         // ... (selectedShip 绘制逻辑不变) ...
    //         const data = selectedShip.gameData;
    //         const currentPos = selectedShip.p3();
    //
    //         if (data.historyPoints && data.historyPoints.length > 0) {
    //             const visiblePoints = data.historyPoints.filter(p => p.t <= currentRenderTime);
    //             visiblePoints.sort((a, b) => a.t - b.t);  // ✅ 新增排序
    //             const htPoints = visiblePoints.map(p => ({ x: p.x, y: p.z, e: p.y }));
    //             htPoints.push({ x: currentPos[0], y: currentPos[2], e: currentPos[1] });
    //             historyVisualNode.setPoints(htPoints);
    //             historyVisualNode.s({ 'shape.border.color': data.fleetColor + 'dd', 'shape.border.width': 4 });
    //             historyVisualNode.s('3d.visible', true);
    //         }
    //         // ... (Target 预测线逻辑不变) ...
    //         let targetToShow = selectedShip.gameData.displayTarget || data.target;
    //         if (targetToShow && (!isReplayMode || selectedShip.gameData.displayTarget)) {
    //             const projPoints = [
    //                 { x: currentPos[0], y: currentPos[2], e: currentPos[1] },
    //                 { x: targetToShow.x, y: targetToShow.z, e: targetToShow.y }
    //             ];
    //             projectedVisualNode.setPoints(projPoints);
    //             projectedVisualNode.s('3d.visible', true);
    //         }
    //     }
    //     else if (trajectoryDisplayMode === 'all') {
    //         ships.forEach(ship => {
    //             if (!shouldShow(ship)) return; // 过滤不活跃单位
    //
    //             // ... (遍历所有 ship 的绘制逻辑不变) ...
    //             const data = ship.gameData;
    //             const trail = trajectoryLines.get(ship.getId());
    //             if (!trail) return;
    //
    //             const currentPos = ship.p3();
    //
    //             if (data.historyPoints && data.historyPoints.length > 0) {
    //                 const visiblePoints = data.historyPoints.filter(p => p.t <= currentRenderTime);
    //                 visiblePoints.sort((a, b) => a.t - b.t);
    //                 const htPoints = visiblePoints.map(p => ({ x: p.x, y: p.z, e: p.y }));
    //                 htPoints.push({ x: currentPos[0], y: currentPos[2], e: currentPos[1] });
    //                 trail.historyNode.setPoints(htPoints);
    //                 trail.historyNode.s('3d.visible', true);
    //             }
    //
    //             let targetToShow = ship.gameData.displayTarget || data.target;
    //             if (targetToShow && (!isReplayMode || ship.gameData.displayTarget)) {
    //                 const projPoints = [
    //                     { x: currentPos[0], y: currentPos[2], e: currentPos[1] },
    //                     { x: targetToShow.x, y: targetToShow.z, e: targetToShow.y }
    //                 ];
    //                 trail.projectedNode.setPoints(projPoints);
    //                 trail.projectedNode.s('3d.visible', true);
    //             }
    //         });
    //     }
    // }

    // 修改 updateTrajectoryVisuals 函数（第三段代码中），修复非故事模式预测轨迹
    function updateTrajectoryVisuals() {
        // 清空所有轨迹节点
        if (historyVisualNode) historyVisualNode.s('3d.visible', false);
        if (projectedVisualNode) projectedVisualNode.s('3d.visible', false);

        trajectoryLines.forEach(trail => {
            if (trail.historyNode) trail.historyNode.s('3d.visible', false);
            if (trail.projectedNode) trail.projectedNode.s('3d.visible', false);
        });

        if (trajectoryDisplayMode === 'none') { return; }

        const shouldShow = (ship) => {
            if (isStoryMode && !ship.gameData.isActive) return false;
            return true;
        };

        if (trajectoryDisplayMode === 'selected' && selectedShip) {
            if (!shouldShow(selectedShip)) return;

            const data = selectedShip.gameData;
            const currentPos = selectedShip.p3();

            // 1. 历史轨迹：完整到当前时间（t <= currentRenderTime）
            let historyHtPoints = [];
            if (data.historyPoints && data.historyPoints.length > 0) {
                const visibleHistory = data.historyPoints.filter(p => p.t <= currentRenderTime);
                visibleHistory.sort((a, b) => a.t - b.t);
                historyHtPoints = visibleHistory.map(p => ({ x: p.x, y: p.z, e: p.y }));
                historyHtPoints.push({ x: currentPos[0], y: currentPos[2], e: currentPos[1] });
                historyVisualNode.setPoints(historyHtPoints);
                historyVisualNode.s({ 'shape.border.color': data.fleetColor + 'dd', 'shape.border.width': 4 });
                historyVisualNode.s('3d.visible', true);
            }

            // 2. 预测轨迹：从当前时间到结束的剩余路径（动态跟随点击）
            let projectedHtPoints = [{ x: currentPos[0], y: currentPos[2], e: currentPos[1] }];

            if (isStoryMode && data.storyKeyframes && data.storyKeyframes.length > 1) {
                const currentAbs = globalStartTime + currentRenderTime;
                // ✅ 严格从当前时间开始（>= currentAbs），只显示剩余路径
                const futureKfs = data.storyKeyframes.filter(kf => kf.t >= currentAbs);
                if (futureKfs.length > 1) {  // 至少2点才画线
                    projectedHtPoints.push(...futureKfs.map(kf => ({ x: kf.x, y: kf.z, e: kf.y })));
                } else if (futureKfs.length === 1) {
                    // 如果只剩终点，也画到终点
                    projectedHtPoints.push({ x: futureKfs[0].x, y: futureKfs[0].z, e: futureKfs[0].y });
                }
            } else {
                // 非故事模式：fallback 到当前 target（保持原逻辑）
                let targetToShow = data.displayTarget || data.target;
                if (targetToShow) {
                    projectedHtPoints.push({ x: targetToShow.x, y: targetToShow.z, e: targetToShow.y });
                }
            }

            if (projectedHtPoints.length > 1) {
                projectedVisualNode.setPoints(projectedHtPoints);
                projectedVisualNode.s('3d.visible', true);
            }
        } else if (trajectoryDisplayMode === 'all') {
            ships.forEach(ship => {
                if (!shouldShow(ship)) return;

                const data = ship.gameData;
                const trail = trajectoryLines.get(ship.getId());
                if (!trail) return;

                const currentPos = ship.p3();

                // 历史轨迹：完整到当前
                let historyHtPoints = [];
                if (data.historyPoints && data.historyPoints.length > 0) {
                    const visibleHistory = data.historyPoints.filter(p => p.t <= currentRenderTime);
                    visibleHistory.sort((a, b) => a.t - b.t);
                    historyHtPoints = visibleHistory.map(p => ({ x: p.x, y: p.z, e: p.y }));
                    historyHtPoints.push({ x: currentPos[0], y: currentPos[2], e: currentPos[1] });
                    trail.historyNode.setPoints(historyHtPoints);
                    trail.historyNode.s('3d.visible', true);
                }

                // 预测轨迹：从当前到结束（同 selected）
                let projectedHtPoints = [{ x: currentPos[0], y: currentPos[2], e: currentPos[1] }];

                if (isStoryMode && data.storyKeyframes && data.storyKeyframes.length > 1) {
                    const currentAbs = globalStartTime + currentRenderTime;
                    const futureKfs = data.storyKeyframes.filter(kf => kf.t >= currentAbs);
                    if (futureKfs.length > 1) {
                        projectedHtPoints.push(...futureKfs.map(kf => ({ x: kf.x, y: kf.z, e: kf.y })));
                    } else if (futureKfs.length === 1) {
                        projectedHtPoints.push({ x: futureKfs[0].x, y: futureKfs[0].z, e: futureKfs[0].y });
                    }
                } else {
                    let targetToShow = data.displayTarget || data.target;
                    if (targetToShow) {
                        projectedHtPoints.push({ x: targetToShow.x, y: targetToShow.z, e: targetToShow.y });
                    }
                }

                if (projectedHtPoints.length > 1) {
                    trail.projectedNode.setPoints(projectedHtPoints);
                    trail.projectedNode.s('3d.visible', true);
                }
            });
        }
    }

    function initSelectionListener() {
        const sm = dataModel.getSelectionModel();
        sm.addSelectionChangeListener((e) => {
            const datas = sm.getSelection();
            if (datas.size() > 0) {
                const node = datas.get(0);
                if (ships.includes(node)) {
                    selectedShip = node;
                    updateCombinedPanel(node);
                    if (isTargetMarkEnabled) { updateTargetMarkings(node); }
                    if (sonarRangeNode) {
                        sonarRangeNode.s('3d.visible', isSonarVisualEnabled);
                        lastUpdateParams = { id: null };
                        checkAndUpdateSonarModel(node);
                    }
                    updateTrajectoryVisuals();
                    // 选中载具时立即刷新通信链路
                    if (isCommVisualEnabled) {
                        CommSystem.update();
                    }
                } else {
                    selectedShip = null;
                    updateCombinedPanel(null);
                    if (sonarRangeNode) sonarRangeNode.s('3d.visible', false);
                    //if (isTargetMarkEnabled) ships.forEach(ship => ship.s('shape3d.blend', null));
                    if (isTargetMarkEnabled) {
                        ships.forEach(ship => {
                            if('submarine' === (ship.gameData.type)){
                                ship.s('shape3d', "/models/模型库/submarine/submarine.json");
                            } else {
                                ship.s('shape3d.blend', null);
                            }
                        });
                    }
                    // 选中非载具节点时清除通信链路
                    if (isCommVisualEnabled) {
                        CommSystem.update();
                    }
                }
            } else {
                selectedShip = null;
                updateCombinedPanel(null);
                if (sonarRangeNode) sonarRangeNode.s('3d.visible', false);
                //if (isTargetMarkEnabled) ships.forEach(ship => ship.s('shape3d.blend', null));
                if (isTargetMarkEnabled) {
                    ships.forEach(ship => {
                        if('submarine' === (ship.gameData.type)){
                            ship.s('shape3d', "/models/模型库/submarine/submarine.json");
                        } else {
                            ship.s('shape3d.blend', null);
                        }
                    });
                }
                // 清空选择时清除通信链路
                if (isCommVisualEnabled) {
                    CommSystem.update();
                }
            }
        });
    }

    function createEnvironment() {
        seaSurface = new ht.Node();
        seaSurface.setName('Infinite Sea');
        seaSurface.s3(WORLD_SIZE, 1, WORLD_SIZE);
        seaSurface.p3(0, WATER_LEVEL, 0);
        seaSurface.s({
            'shape3d': 'plane', 'shape3d.image': 'waterTexture',
            'shape3d.uv.scale': [5000, 5000],
            'shape3d.transparent': true, 'shape3d.opacity': 0.6, 'shape3d.reverse.cull': true,
            'shape3d.light': true, '3d.movable': false, '3d.selectable': false
        });
        dataModel.add(seaSurface);
        let seaBed = new ht.Node();
        seaBed.setName('Deep Sea Bed');
        seaBed.s3(WORLD_SIZE, 1, WORLD_SIZE);
        seaBed.p3(0, SEA_BED_LEVEL, 0);
        seaBed.s({
            'shape3d': 'plane', 'shape3d.image': 'sandTexture',
            'shape3d.uv.scale': [2000, 2000],
            'shape3d.reverse.cull': true, 'all.light': false, '3d.movable': false, '3d.selectable': false
        });
        dataModel.add(seaBed);
    }

    // --- 核心重构：时间轴与游戏循环逻辑 ---
    function handleTimelineHover(e) {
        // --- 修改点：计算基准 ---
        const baseTime = isStoryMode ? storyDuration : maxSimulationTime;

        if (baseTime <= 0) return;

        const box = document.getElementById('timelineTrackBox').getBoundingClientRect();
        const offsetX = e.clientX - box.left;
        const percent = Math.max(0, Math.min(1, offsetX / box.width));

        const hoverTime = percent * baseTime;

        const tooltip = document.getElementById('timelineTooltip');
        tooltip.style.display = 'block';
        tooltip.style.left = offsetX + 'px';
        tooltip.innerText = formatSimTime(hoverTime);
    }

    function hideTimelineTooltip() {
        document.getElementById('timelineTooltip').style.display = 'none';
    }

    // 新增：彻底删除指定时间之后的日志（用于回跳时清理）
    function removeFutureLogs(time) {
        const logContent = document.getElementById('logContent');
        const entries = Array.from(logContent.getElementsByClassName('log-entry'));

        // 从后往前遍历，删除所有时间戳大于目标时间的日志
        for (let i = entries.length - 1; i >= 0; i--) {
            const entry = entries[i];
            const timestamp = parseFloat(entry.getAttribute('data-timestamp'));
            if (!isNaN(timestamp) && timestamp > time) {
                entry.remove();
            }
        }
    }

    // 新增：重置所有探测器的内部状态（避免回跳时触发错误的 Lost/Found）
    function resetDetectionState() {
        ships.forEach(ship => {
            if (ship.gameData && ship.gameData.lastFrameDetected) {
                ship.gameData.lastFrameDetected.clear();
            }
        });
    }

    // 新增：快速模拟时间段内的探测事件 (步进 1000ms)
    function simulateIntermediateEvents(fromTime, toTime) {
        const step = 1000;
        let simTime = fromTime + step;

        while (simTime <= toTime) {
            currentRenderTime = simTime;
            ships.forEach(ship => {
                updateShipStoryPosition(ship, simTime, true);  // ✅ 强制 true，确保模拟不添加点
            });
            updateDetectionSystem(false);
            simTime += step;
        }
        // ✅ 新增：模拟结束后，重置所有 lastHistoryPos 到最终位置
        ships.forEach(ship => {
            const pos = ship.p3();
            ship.gameData.lastHistoryPos = { x: pos[0], y: pos[1], z: pos[2] };
        });
    }

    function handleTimelineClick(e) {
        const baseTime = isStoryMode ? storyDuration : maxSimulationTime;
        if (baseTime <= 0) return;

        const box = document.getElementById('timelineTrackBox').getBoundingClientRect();
        const offsetX = e.clientX - box.left;
        let percent = Math.max(0, Math.min(1, offsetX / box.width));

        const targetTime = percent * baseTime;

        if (isStoryMode) {
            if (targetTime < currentRenderTime) {
                removeFutureLogs(targetTime);
                resetDetectionState();
                skipHistoryAdd = true;  // ✅ 全局标志
                ships.forEach(ship => updateShipStoryPosition(ship, targetTime));  // 无参数
                skipHistoryAdd = false;

                // ✅ 强制重置 lastHistoryPos
                ships.forEach(ship => {
                    const pos = ship.p3();
                    ship.gameData.lastHistoryPos = { x: pos[0], y: pos[1], z: pos[2] };
                });

                updateDetectionSystem(true);
            } else {
                // Forward Jump
                simulateIntermediateEvents(currentRenderTime, targetTime);
            }
            currentRenderTime = targetTime;
            filterLogsByTime(currentRenderTime);
            updateVehiclePanelData();
            updateTrajectoryVisuals();
        } else {
            // 非故事模式（不变）
            currentRenderTime = targetTime;
            if (percent > 0.99) {
                isReplayMode = false;
                currentRenderTime = maxSimulationTime;
                restoreLiveState();
                filterLogsByTime(currentRenderTime);
            } else {
                isReplayMode = true;
                filterLogsByTime(currentRenderTime);
                updateShipPositionsForReplay(currentRenderTime);
            }
        }

        updateTimelineUI();
    }

    // 新增：恢复直播状态的函数
    function restoreLiveState() {
        ships.forEach(ship => {
            const data = ship.gameData;
            // 恢复位置
            if (data.livePos) {
                ship.p3(data.livePos.x, data.livePos.y, data.livePos.z);
                // 恢复朝向 (如果有目标)
                if (data.target) {
                    ship.lookAt([data.target.x, data.target.y, data.target.z], data.lookDirection);//！！！！！！！lookAt可能有覆盖关系
                }
            }
            // 清除回放时的临时目标
            data.displayTarget = null;
        });

        // 强制刷新所有面板数据以显示最新状态
        updateVehiclePanelData();
        updateDetectionSystem(false); // 允许记录日志
        updateTrajectoryVisuals();
    }

    function updateTimelineUI() {
        const thumb = document.getElementById('timelineThumb');
        const progress = document.getElementById('timelineProgress');
        const liveBadge = document.getElementById('liveBadge');

        let percent = 0;

        // --- 修改点：区分故事模式与普通模式的进度计算 ---
        if (isStoryMode) {
            // 故事模式：基于总时长计算百分比
            if (storyDuration > 0) {
                percent = (currentRenderTime / storyDuration) * 100;
            }
            // 强制隐藏 LIVE 标签
            liveBadge.style.opacity = 0;
            liveBadge.classList.remove('active');
        } else {
            // 随机/编队模式：基于当前最大仿真时间
            if (maxSimulationTime > 0) {
                percent = (currentRenderTime / maxSimulationTime) * 100;
            }
            // 只有在追上最新时间时才显示 LIVE
            if (!isReplayMode) {
                liveBadge.style.opacity = 1;
                liveBadge.classList.add('active');
            } else {
                liveBadge.style.opacity = 0;
                liveBadge.classList.remove('active');
            }
        }

        // 边界限制
        if (percent > 100) percent = 100;
        if (percent < 0) percent = 0;

        thumb.style.left = percent + '%';
        progress.style.width = percent + '%';

        document.getElementById('simTimeDisplay').innerText = formatSimTime(currentRenderTime);
    }

    // 回放模式下的位置插值计算
    function updateShipPositionsForReplay(time) {
        ships.forEach(ship => {
            const hist = ship.gameData.historyPoints;
            const targetHist = ship.gameData.targetHistory;

            if (!hist || hist.length === 0) return;

            // 1. 还原位置 (Position Interpolation)
            let idx = -1;
            for (let i = 0; i < hist.length; i++) {
                if (hist[i].t > time) {
                    idx = i;
                    break;
                }
            }

            if (idx === -1) {
                const last = hist[hist.length - 1];
                ship.p3(last.x, last.y, last.z);
            } else if (idx === 0) {
                const first = hist[0];
                ship.p3(first.x, first.y, first.z);
            } else {
                const pA = hist[idx - 1];
                const pB = hist[idx];
                const timeSpan = pB.t - pA.t;
                if (timeSpan <= 0) {
                    ship.p3(pA.x, pA.y, pA.z);
                } else {
                    const ratio = (time - pA.t) / timeSpan;
                    const x = pA.x + (pB.x - pA.x) * ratio;
                    const y = pA.y + (pB.y - pA.y) * ratio;
                    const z = pA.z + (pB.z - pA.z) * ratio;
                    ship.p3(x, y, z);
                }
            }

            // 2. 还原目标点 (Restore Target)
            // 查找在当前时间点生效的目标（即最后一个开始时间 <= 当前时间的目标）
            let activeTarget = null;
            if (targetHist && targetHist.length > 0) {
                for (let i = targetHist.length - 1; i >= 0; i--) {
                    if (targetHist[i].t <= time) {
                        activeTarget = targetHist[i].target;
                        break;
                    }
                }
            }
            // 将还原的历史目标临时存储，供面板和轨迹使用
            ship.gameData.displayTarget = activeTarget;

            // 3. 还原朝向 (Restore Orientation)
            if (activeTarget) {
                ship.lookAt([activeTarget.x, activeTarget.y, activeTarget.z], ship.gameData.lookDirection);
            }
        });

        // 关键修复：在回放设置完所有船位置后，强制刷新面板数据和检测系统
        updateVehiclePanelData();
        updateDetectionSystem(true); // true 表示是回放模式，不写新日志
    }

    function startGameLoop() {
        lastFrameTimestamp = performance.now();
        document.getElementById('simTimeDisplay').innerText = formatSimTime(0);

        function update(timestamp) {
            if (!lastFrameTimestamp) lastFrameTimestamp = timestamp;
            const deltaTime = timestamp - lastFrameTimestamp;
            lastFrameTimestamp = timestamp;

            if (!isPaused) {
                const scaledDelta = deltaTime * globalTimeScale;

                // --- 修改点：完全分离故事模式与普通模式的循环逻辑 ---
                if (isStoryMode) {
                    // 1. 时间推进
                    currentRenderTime += scaledDelta;

                    // 2. 结束检查 (播放完成后停留在最后)
                    if (currentRenderTime >= storyDuration) {
                        currentRenderTime = storyDuration;
                        // 可以选择自动暂停: isPaused = true; document.getElementById('mainPlayBtn').innerText = "▶";
                    }

                    // 3. 物理与逻辑更新
                    ships.forEach(ship => {
                        updateShipStoryPosition(ship, currentRenderTime,false);
                    });

                    // 4. 实时刷新系统 (允许生成日志)
                    updateDetectionSystem(false);
                    updateVehiclePanelData();

                    // 5. 确保日志面板跟随时间滚动/过滤
                    filterLogsByTime(currentRenderTime);

                } else {
                    // --- 原有的随机/编队模式逻辑 (保持不变) ---
                    if (!isReplayMode) {
                        maxSimulationTime += scaledDelta;
                        currentRenderTime = maxSimulationTime;
                        ships.forEach(ship => { moveShip(ship, maxSimulationTime); });
                        updateDetectionSystem(false);
                        updateVehiclePanelData();
                    } else {
                        currentRenderTime += scaledDelta;
                        filterLogsByTime(currentRenderTime);
                        if (currentRenderTime >= maxSimulationTime) {
                            currentRenderTime = maxSimulationTime;
                            isReplayMode = false;
                            restoreLiveState();
                            filterLogsByTime(currentRenderTime);
                        } else {
                            updateShipPositionsForReplay(currentRenderTime);
                        }
                    }
                }

                updateTimelineUI();
            }

            // 视觉相关更新 (每帧都执行，与暂停无关)
            if (selectedShip && sonarRangeNode && isSonarVisualEnabled) {
                checkAndUpdateSonarModel(selectedShip);
            }
            CommSystem.update();
            updateTrajectoryVisuals();
            updateCamera();

            requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
    }

    // 修改 moveShip：增加时间戳记录
    function moveShip(ship, currentTime) {
        // --- 模式判断 ---
        if (isStoryMode) {
            updateShipStoryPosition(ship, currentTime,false);
            return;
        }

        // --- 以下为原有的随机/Formation模式逻辑，保持不变 ---
        const data = ship.gameData;
        if (data.baseSpeed === 0) return;

        const currentPos = ship.p3();
        const target = data.target;

        const distFromLastHist = Math.sqrt(
            (currentPos[0] - data.lastHistoryPos.x)**2 +
            (currentPos[1] - data.lastHistoryPos.y)**2 +
            (currentPos[2] - data.lastHistoryPos.z)**2
        );
        if (distFromLastHist > 20 * UNIT_SCALE) {
            data.historyPoints.push({ x: currentPos[0], y: currentPos[1], z: currentPos[2], t: currentTime });
            data.lastHistoryPos = { x: currentPos[0], y: currentPos[1], z: currentPos[2] };
        }

        const dx = target.x - currentPos[0];
        const dy = target.y - currentPos[1];
        const dz = target.z - currentPos[2];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

        if (dist < 10 * UNIT_SCALE) {
            if (simulationMode === 'random') {
                const newTarget = getRandomPosition(currentPos[1], data.minY, data.maxY);
                data.target = newTarget;
                if (!data.targetHistory) data.targetHistory = [];
                data.targetHistory.push({ t: currentTime, target: {x: newTarget.x, y: newTarget.y, z: newTarget.z} });
            }
            data.livePos = { x: currentPos[0], y: currentPos[1], z: currentPos[2] };
            return;
        }

        const nx = dx / dist; const ny = dy / dist; const nz = dz / dist;
        const nextX = currentPos[0] + nx * data.speed;
        const nextY = currentPos[1] + ny * data.speed;
        const nextZ = currentPos[2] + nz * data.speed;

        let collision = false;
        let collisionSource = null;

        for (let otherShip of ships) {
            if (otherShip === ship) continue;
            if (Math.abs(otherShip.p3()[1] - currentPos[1]) > 50 * UNIT_SCALE) continue;
            const ox = otherShip.p3()[0]; const oz = otherShip.p3()[2];
            const distToOther = Math.sqrt((nextX - ox)**2 + (nextZ - oz)**2);
            const myRadius = data.radius * globalModelScale;
            const otherRadius = otherShip.gameData.radius * globalModelScale;
            if (distToOther < (myRadius + otherRadius + 50 * UNIT_SCALE * globalModelScale)) {
                collision = true;
                collisionSource = otherShip;
                break;
            }
        }

        if (collision && collisionSource) {
            const cx = currentPos[0]; const cz = currentPos[2];
            const ox = collisionSource.p3()[0]; const oz = collisionSource.p3()[2];
            let avoidDx = cx - ox; let avoidDz = cz - oz;
            let len = Math.sqrt(avoidDx * avoidDx + avoidDz * avoidDz);
            if (len === 0) { avoidDx = 1; avoidDz = 0; len = 1; }
            const repelSpeed = data.speed;
            const repelX = cx + (avoidDx / len) * repelSpeed;
            const repelZ = cz + (avoidDz / len) * repelSpeed;
            ship.p3(repelX, currentPos[1], repelZ);

            data.livePos = { x: repelX, y: currentPos[1], z: repelZ };

            if (simulationMode === 'random') {
                const newTarget = getRandomPosition(currentPos[1], data.minY, data.maxY);
                data.target = newTarget;
                if (!data.targetHistory) data.targetHistory = [];
                data.targetHistory.push({ t: currentTime, target: {x: newTarget.x, y: newTarget.y, z: newTarget.z} });
            }
            if (ship.gameData.fleetId === currentObserverFleetId) {
                document.getElementById('fleetStatus').innerText = `${ship.getName()} 正在避让...`;
                setTimeout(() => { if (currentObserverFleetId === ship.gameData.fleetId) document.getElementById('fleetStatus').innerText = '正常巡航'; }, 1000);
            }
        } else {
            ship.p3(nextX, nextY, nextZ);
            //ship.lookAt([target.x, target.y, target.z], data.lookDirection);
            if (data.type !== 'sonar') {
                ship.lookAt([target.x, target.y, target.z], data.lookDirection);
            }
            data.livePos = { x: nextX, y: nextY, z: nextZ };
        }
    }

    // 新增：故事模式位置更新逻辑
    function updateShipStoryPosition(ship, relativeTime, skipAddHistory = false) {
        const data = ship.gameData;
        const kfs = data.storyKeyframes;
        if (!kfs || kfs.length === 0) return;

        const currentAbs = globalStartTime + relativeTime;

        // 生命周期检查（不变）
        if (currentAbs < data.startTime || currentAbs > data.endTime) {
            if (data.isActive) {
                data.isActive = false;
                ship.s('3d.visible', false);
                if (selectedShip === ship) {
                    dataModel.getSelectionModel().clearSelection();
                }
            }
            return;
        }

        if (!data.isActive) {
            data.isActive = true;
            ship.s('3d.visible', true);
        }

        // 终点处理（不变）
        if (currentAbs >= kfs[kfs.length - 1].t) {
            const last = kfs[kfs.length - 1];
            ship.p3(last.x, last.y, last.z);
            data.livePos = {x: last.x, y: last.y, z: last.z};
            data.speedLabel = "0 kt";
            data.target = { x: last.x, y: last.y, z: last.z };
            return;
        }

        // 插值计算（不变）
        let startKF = kfs[0];
        let endKF = kfs[1];

        if (kfs.length === 1) {
            ship.p3(startKF.x, startKF.y, startKF.z);
            data.target = { x: startKF.x, y: startKF.y, z: startKF.z };
            return;
        }

        for (let i = 0; i < kfs.length - 1; i++) {
            if (currentAbs >= kfs[i].t && currentAbs < kfs[i+1].t) {
                startKF = kfs[i];
                endKF = kfs[i+1];
                break;
            }
        }

        const timeSpan = endKF.t - startKF.t;
        const ratio = timeSpan > 0 ? (currentAbs - startKF.t) / timeSpan : 0;

        const currX = startKF.x + (endKF.x - startKF.x) * ratio;
        const currY = startKF.y + (endKF.y - startKF.y) * ratio;
        const currZ = startKF.z + (endKF.z - startKF.z) * ratio;

        ship.p3(currX, currY, currZ);
        data.livePos = {x: currX, y: currY, z: currZ};

        if (data.type === 'sonar') {
            // 声呐浮标特殊处理
        } else {
            ship.lookAt([endKF.x, endKF.y, endKF.z], data.lookDirection);
        }
        data.target = { x: endKF.x, y: endKF.y, z: endKF.z };

        // 速度计算（不变）
        const dx = (endKF.x - startKF.x) / UNIT_SCALE;
        const dy = (endKF.y - startKF.y) / UNIT_SCALE;
        const dz = (endKF.z - startKF.z) / UNIT_SCALE;
        const distM = Math.sqrt(dx*dx + dy*dy + dz*dz);
        const timeS = timeSpan / 1000;

        if (timeS > 0) {
            const speedMs = distM / timeS;
            const speedKt = (speedMs * 1.94384).toFixed(1);
            data.speedLabel = `${speedKt} kt`;
        } else {
            data.speedLabel = "0 kt";
        }

// 历史轨迹记录：使用全局 skipHistoryAdd
        const lastHist = data.lastHistoryPos;
        const distFromLast = Math.sqrt((currX - lastHist.x)**2 + (currY - lastHist.y)**2 + (currZ - lastHist.z)**2);

        if (skipHistoryAdd) {
            // 跳过时只更新 lastHistoryPos，绝不 push
            data.lastHistoryPos = { x: currX, y: currY, z: currZ };
            console.log(`[跳过添加] ${ship.getName()} @ ${relativeTime}ms (global flag)`);
        } else if (distFromLast > 20 * UNIT_SCALE) {
            data.historyPoints.push({ x: currX, y: currY, z: currZ, t: relativeTime });
            data.lastHistoryPos = { x: currX, y: currY, z: currZ };
            console.log(`[轨迹添加] ${ship.getName()} @ ${relativeTime}ms, dist=${distFromLast.toFixed(0)}`);
        }
    }

    const keys = { w: false, s: false, a: false, d: false, q: false, e: false, shift: false };
    function initKeyboardControl() {
        const controlKeys = ['w', 'a', 's', 'd', 'q', 'e', 'shift'];
        window.addEventListener('keydown', (e) => {
            const key = e.key.toLowerCase();
            if (isFollowing && controlKeys.includes(key)) stopFollowing();
            if (controlKeys.includes(key) || e.key === 'Shift') e.stopPropagation();
            if (keys.hasOwnProperty(key)) keys[key] = true;
            if (e.key === 'Shift') keys.shift = true;
        }, true);
        window.addEventListener('keyup', (e) => {
            const key = e.key.toLowerCase();
            if (controlKeys.includes(key) || e.key === 'Shift') e.stopPropagation();
            if (keys.hasOwnProperty(key)) keys[key] = false;
            if (e.key === 'Shift') keys.shift = false;
        }, true);
    }

    function updateCamera() {
        if (isFollowing && followedShip) {
            updateFollowCamera();
            return;
        }
        updateFreeCamera();
    }

    function updateFreeCamera() {
        const eye = graph3d.getEye();
        const center = graph3d.getCenter();
        let speed = 5 * UNIT_SCALE;
        if (keys.shift) speed *= 5;

        let dx = center[0] - eye[0]; let dz = center[2] - eye[2];
        const len = Math.sqrt(dx * dx + dz * dz);
        if (len > 0.001) { dx /= len; dz /= len; } else { dx = 0; dz = -1; }
        const rx = -dz; const rz = dx;

        let moveX = 0, moveZ = 0, moveY = 0;
        if (keys.w) { moveX += dx * speed; moveZ += dz * speed; }
        if (keys.s) { moveX -= dx * speed; moveZ -= dz * speed; }
        if (keys.d) { moveX += rx * speed; moveZ += rz * speed; }
        if (keys.a) { moveX -= rx * speed; moveZ -= rz * speed; }
        if (keys.q) { moveY += speed; }
        if (keys.e) { moveY -= speed; }

        if (moveX !== 0 || moveZ !== 0 || moveY !== 0) {
            let nextEyeX = eye[0] + moveX;
            let nextEyeY = eye[1] + moveY;
            let nextEyeZ = eye[2] + moveZ;
            let nextCenterX = center[0] + moveX;
            let nextCenterY = center[1] + moveY;
            let nextCenterZ = center[2] + moveZ;

            if (nextEyeY < BASE_CAM_MIN_Y) { const diff = BASE_CAM_MIN_Y - nextEyeY; nextEyeY = BASE_CAM_MIN_Y; nextCenterY += diff; }
            if (nextEyeY > BASE_CAM_MAX_Y) { const diff = BASE_CAM_MAX_Y - nextEyeY; nextEyeY = BASE_CAM_MAX_Y; nextCenterY += diff; }

            graph3d.setEye([nextEyeX, nextEyeY, nextEyeZ]);
            graph3d.setCenter([nextCenterX, nextCenterY, nextCenterZ]);
        }
    }

    function updateFollowCamera() {
        if (!followedShip) return;
        const node = followedShip;
        const pos = node.p3();
        const cosEl = Math.cos(followElevation);
        const camX = pos[0] + followDistance * Math.sin(followAzimuth) * cosEl;
        const camY = pos[1] + followDistance * Math.sin(followElevation);
        const camZ = pos[2] + followDistance * Math.cos(followAzimuth) * cosEl;
        graph3d.setEye([camX, camY, camZ]);
        graph3d.setCenter(pos);
    }

    function updateVehiclePanelData() {
        let activeCount = 0;
        let firstActiveShip = null; // 仅用于故事模式

        ships.forEach(ship => {
            if (ship.gameData.fleetId === currentObserverFleetId) {
                const item = document.getElementById(`v-item-${ship.getId()}`);
                if (item) {
                    if (isStoryMode) {
                        const isActive = ship.gameData.isActive;
                        item.style.display = isActive ? 'flex' : 'none';
                        if (isActive) {
                            activeCount++;
                            if (!firstActiveShip) firstActiveShip = ship; // ✅ 只在故事模式记录
                        }
                    } else {
                        item.style.display = 'flex';
                        activeCount++;
                        // ✅ 删除这行: if (!firstActiveShip) firstActiveShip = ship;
                    }
                }

                // 更新数据
                if ((!isStoryMode || ship.gameData.isActive)) {
                    // 更新坐标 (原逻辑)
                    if (ship.heightDOM) {
                        const pos = ship.p3();
                        const label = `(${ (pos[0]/UNIT_SCALE).toFixed(0) }, ${ (pos[1]/UNIT_SCALE).toFixed(0) }, ${ (pos[2]/UNIT_SCALE).toFixed(0) })`;
                        ship.heightDOM.innerText = label;
                    }

                    // --- 修改点：实时更新速度 ---
                    if (ship.speedDOM) {
                        ship.speedDOM.innerText = ship.gameData.speedLabel;
                    }
                }
            }
        });

        const emptyMsg = document.getElementById('vehicleListEmptyMsg');
        if (emptyMsg) {
            emptyMsg.style.display = (activeCount === 0) ? 'block' : 'none';
        }

        // ✅ 智能聚焦逻辑完全包裹在 isStoryMode 内
        if (isStoryMode) {
            // 情况1: 当前没有选中任何单位,但有活跃单位出现了
            if (!selectedShip && firstActiveShip) {
                focusOnShipInstant(firstActiveShip);
                dataModel.getSelectionModel().setSelection(firstActiveShip);
            }
            // 情况2: 当前选中的单位已经消失(不活跃),且有其他活跃单位
            else if (selectedShip && !selectedShip.gameData.isActive && firstActiveShip) {
                focusOnShipInstant(firstActiveShip);
                dataModel.getSelectionModel().setSelection(firstActiveShip);
            }
        }

        if (selectedShip) { updateCombinedPanel(selectedShip); }
    }

    function toggleFollow(ship, btn) {
        if (isFollowing && followedShip === ship) { stopFollowing(); return; }
        stopFollowing();
        isFollowing = true;
        followedShip = ship;

        try {
            const pos = ship.p3();
            let vx, vz;
            if (ship.gameData.target) {
                let target = ship.gameData.target;
                let dx = target.x - pos[0]; let dz = target.z - pos[2];
                const dist = Math.sqrt(dx * dx + dz * dz);
                vx = dist > 0 ? dx / dist : 0; vz = dist > 0 ? dz / dist : 1;
            } else { vx = 0; vz = 1; }
            const rx = vz; const rz = -vx;
            let forwardMultiplier = 2.0; let rightOffsetVal = 200 * UNIT_SCALE;
            if (ship.getName().includes('反潜机')) { forwardMultiplier = 4.0; rightOffsetVal = -200 * UNIT_SCALE; }
            if (ship.gameData.type === 'sonar') { forwardMultiplier = 10.0; rightOffsetVal = 20 * UNIT_SCALE; }
            const shipLength = ship.s3()[2];
            const forwardOffset = Math.max(50 * UNIT_SCALE, shipLength * forwardMultiplier);
            const heightOffset = 100 * UNIT_SCALE;
            const camX = pos[0] + (vx * forwardOffset) + (rx * rightOffsetVal);
            const camZ = pos[2] + (vz * forwardOffset) + (rz * rightOffsetVal);
            const camY = pos[1] + heightOffset;

            const ex = camX - pos[0]; const ey = camY - pos[1]; const ez = camZ - pos[2];
            followDistance = Math.sqrt(ex * ex + ey * ey + ez * ez) || (300 * UNIT_SCALE);
            followAzimuth = Math.atan2(ex, ez);
            followElevation = Math.asin(Math.max(-1, Math.min(1, ey / followDistance)));
            graph3d.moveCamera([camX, camY, camZ], pos, { duration: 1000 });
        } catch (e) {
            followAzimuth = 0; followElevation = 20 * Math.PI / 180; followDistance = 800 * UNIT_SCALE;
        }
        if (btn) { btn.classList.add('active'); btn.innerText = '🔴 停止'; }
    }

    function stopFollowing() {
        isFollowing = false; followedShip = null;
        const btns = document.querySelectorAll('.btn-follow');
        btns.forEach(b => { b.classList.remove('active'); b.innerText = '🚀 跟随'; });
    }

    function moveToTacticalView(node) {
        const pos = node.p3();
        let vx, vz;
        if (node.gameData.target) {
            let target = node.gameData.target;
            let dx = target.x - pos[0]; let dz = target.z - pos[2];
            const dist = Math.sqrt(dx * dx + dz * dz);
            vx = dist > 0 ? dx / dist : 0; vz = dist > 0 ? dz / dist : 1;
        } else { vx = 0; vz = 1; }
        const rx = vz; const rz = -vx;
        let forwardMultiplier = 2.0; let rightOffsetVal = 200 * UNIT_SCALE;
        if (node.getName().includes('反潜机')) { forwardMultiplier = 4.0; rightOffsetVal = -200 * UNIT_SCALE; }
        if (node.gameData.type === 'sonar') { forwardMultiplier = 10.0; rightOffsetVal = 20 * UNIT_SCALE; }
        const shipLength = node.s3()[2];
        const forwardOffset = Math.max(50 * UNIT_SCALE, shipLength * forwardMultiplier);
        const heightOffset = 100 * UNIT_SCALE;
        const camX = pos[0] + (vx * forwardOffset) + (rx * rightOffsetVal);
        const camZ = pos[2] + (vz * forwardOffset) + (rz * rightOffsetVal);
        const camY = pos[1] + heightOffset;
        graph3d.moveCamera([camX, camY, camZ], pos, { duration: 1000 });
    }

    function setupInteraction() {
        updateEnvironmentMode(true);
        // 修改：获取xyz坐标并更新到界面
        graph3d.mp((e) => {
            if (e.property === 'eye') {
                const eye = e.newValue;
                const x = (eye[0] / UNIT_SCALE).toFixed(0);
                const y = (eye[1] / UNIT_SCALE).toFixed(0);
                const z = (eye[2] / UNIT_SCALE).toFixed(0);
                document.getElementById('camPos').innerText = `(${x}, ${y}, ${z})`;
                updateEnvironmentMode(eye[1] > WATER_LEVEL);
            }
        });
        const initialEye = graph3d.getEye();
        if(initialEye) {
            // 初始化时也设置坐标
            const x = (initialEye[0] / UNIT_SCALE).toFixed(0);
            const y = (initialEye[1] / UNIT_SCALE).toFixed(0);
            const z = (initialEye[2] / UNIT_SCALE).toFixed(0);
            document.getElementById('camPos').innerText = `(${x}, ${y}, ${z})`;
            updateEnvironmentMode(initialEye[1] > WATER_LEVEL);
        }
        graph3d.mi((e) => {
            if (e.kind === 'doubleClickData') { const node = e.data; stopFollowing(); moveToTacticalView(node); }
            else if (e.kind === 'doubleClickBackground') { stopFollowing(); graph3d.moveCamera([0, 800 * UNIT_SCALE, 1500 * UNIT_SCALE], [0, 0, 0], { duration: 1000 }); }
        });

        const graphDom = document.getElementById('graph3d');
        graphDom.addEventListener('pointerdown', (ev) => {
            if (!isFollowing) return;
            isPointerDown = true;
            lastPointerX = ev.clientX; lastPointerY = ev.clientY;
            try { graphDom.setPointerCapture(ev.pointerId); } catch(e){}
        });
        graphDom.addEventListener('pointermove', (ev) => {
            if (!isPointerDown || !isFollowing) return;
            const dx = ev.clientX - lastPointerX;
            const dy = ev.clientY - lastPointerY;
            lastPointerX = ev.clientX; lastPointerY = ev.clientY;
            followAzimuth -= dx * 0.005;
            followElevation += dy * 0.005;
            const limit = 0.05;
            followElevation = Math.max(-Math.PI/2 + limit, Math.min(Math.PI/2 - limit, followElevation));
        });
        graphDom.addEventListener('pointerup', (ev) => {
            if (!isPointerDown) return;
            isPointerDown = false;
            try { graphDom.releasePointerCapture(ev.pointerId); } catch(e){}
        });
        graphDom.addEventListener('pointerleave', () => { isPointerDown = false; });
        graphDom.addEventListener('wheel', (ev) => {
            if (!isFollowing) return;
            ev.preventDefault();
            const factor = 1 + ev.deltaY * 0.001;
            followDistance *= factor;
            const minD = 50 * UNIT_SCALE;
            const maxD = 20000 * UNIT_SCALE;
            followDistance = Math.max(minD, Math.min(maxD, followDistance));
        }, { passive: false });
    }

    let currentMode = null;
    function updateEnvironmentMode(isAboveWater) {
        if (currentMode === isAboveWater) return;
        currentMode = isAboveWater;
        const domEnv = document.getElementById('envMode');
        const viewStyle = graph3d.getView().style;

        // 控制海面网格
        if (worldGridNode) {
            if (isAboveWater) {
                worldGridNode.s('shape3d.opacity', 1.0);
            } else {
                worldGridNode.s('shape3d.opacity', 0.03);
            }
        }

        if (isAboveWater) {
            domEnv.innerText = "水面航行"; domEnv.style.color = "#00e5ff"; viewStyle.background = '#d4e1fa';
            graph3d.setFogColor('#d4e1fa'); graph3d.setFogNear(3000 * UNIT_SCALE); graph3d.setFogFar(50000 * UNIT_SCALE); graph3d.setFogDisabled(false);
        } else {
            domEnv.innerText = "深海潜航"; domEnv.style.color = "#ff4081"; viewStyle.background = '#0A2D46';
            graph3d.setFogColor('#0A2D46'); graph3d.setFogNear(100 * UNIT_SCALE); graph3d.setFogFar(6000 * UNIT_SCALE); graph3d.setFogDisabled(false);
        }
    }
