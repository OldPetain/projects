/**
 * HT for web顶层包
 */
declare namespace ht {

    var Style: any;
    var Color: any;

    type ShapeType = 'rect' | 'circle' | 'oval' | 'roundRect' | 'star' | 'triangle' | 'hexagon' | 'pentagon' | 'diamond' | 'rightTriangle' | 'parallelogram' | 'trapezoid';
    type GradientType = 'linear.southwest' | 'linear.southeast' | 'linear.northwest' | 'linear.northeast' | 'linear.north' | 'linear.south' | 'linear.west' | 'linear.east' | 'radial.center' | 'radial.southwest' | 'radial.southeast' | 'radial.northwest' | 'radial.northeast' | 'radial.north' | 'radial.south' | 'radial.west' | 'radial.east' | 'spread.horizontal' | 'spread.vertical' | 'spread.diagonal' | 'spread.antidiagonal' | 'spread.north' | 'spread.south' | 'spread.west' | 'spread.east';
    type View = ht.graph3d.Graph3dView | ht.graph.GraphView;

    /**
     * 事件通知管理器，可对其添加监听函数、删除监听函数，以及派发事件到所有监听函数
     */
    export class Notifier {

        /**
         * 增加监听器
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
         * @returns {boolean}
         */
        add(listener: Function, scope?: any, ahead?: boolean): boolean;

        /**
         * 是否包含此监听器函数
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         * @returns {boolean}
         */
        contains(listener: Function, scope?: any): boolean;

        /**
         * 派发事件，依次调用所有的监听器函数
         * @param {any} event 事件对象
         */
        fire(event: any): void;

        /**
         * 获取类声明(构造函数)
         * @returns {Function} 类声明(构造函数)
         */
        getClass(): Function;

        /**
         * 获取类全名
         * @returns {string} 类全名
         */
        getClassName(): string;

        /**
         * 获取父类声明(构造函数)
         * @returns {Function} 父类声明(构造函数)
         */
        getSuperClass(): any;

        /**
         * 删除监听器
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         */
        remove(listener: Function, scope?: any): void;
    }

    export class List {
        constructor(array?: any[])
        /**
         * 添加元素
         * @param {any} item 元素
         * @param {number} index 指定位置
         * @returns {number | Array<any>} 返回添加的元素
         */
        add(item: any, index?: number): number | Array<any>;

        /**
         * 将一批元素加入到当前集合中
         * @param {Array|List} array 元素数组或集合
         */
        addAll(array: any[] | List): void;

        /**
         * 清空集合
         * @returns {Array<any>} 返回数组
         */
        clear(): Array<any>;

        /**
         * 判断当前集合是否包含参数元素
         * @param {Object} item 是否包含此元素
         */
        contains(item: any): boolean

        /**
         * 提供一个回调函数遍历此集合
         * @param {Function} func 遍历函数
         * @param {Object} [scope] 函数域
         * @example 
         * list.each(function(item) {
         *     console.log(item);
         * });
         */
        each(func: (item: any, index?: number) => void, scope?: any): void;

        /**
         * 提供一个回调函数遍历此集合
         * @param {Function} func 遍历函数
         * @param {Object} [scope] 函数域
         * @example 
         * list.forEach(function(item) {
         *     console.log(item);
         * });
         */
        forEach(func: (item: any, index?: number) => void, scope?: any): void;

        /**
         * 返回索引位置的的元素
         * @param {number} index 索引
         * @returns {Object} 处于索引位置的元素
         */
        get(index: number): any;

        /**
         * 获取类声明(构造函数)
         * @returns {Function} 类声明(构造函数)
         */
        getClass(): Function;

        /**
         * 获取类全名
         * @returns {string} 类全名
         */
        getClassName(): string;

        /**
         * 获取父类声明(构造函数)
         * @returns {Function} 父类声明(构造函数)
         */
        getSuperClass(): any;

        /**
         * 获得参数元素的索引
         * @param {Object} item 元素
         * @returns {number} 元素的索引
         */
        indexOf(item: any): number;

        /**
         * 判断集合是否为空
         * @returns {boolean} 集合是否为空
         */
        isEmpty(): boolean;

        /**
         * 向集合的末尾添加一个或多个元素
         * @param {any} item 元素
         */
        push(item: any): void;

        /**
         * 删除集合的最后一个元素并返回删除的元素。
         * @returns {any} 被删除的元素
         */
        pop(): any;

        /**
         * 将参数元素从集合中删除
         * @param {Object} item 要删除的元素
         * @returns {number} 要删除的元素的索引
         */
        remove(item: any): number;

        /**
         * 删除索引位置的元素
         * @param {number} index 要删除的索引
         * @returns {Ojbect} 删除的元素
         */
        removeAt(index: number): any;

        /**
         * 将集合中的元素顺序倒序排序
         */
        reverse(): void;

        /**
         * 提供一个回调函数倒序遍历此集合
         * @param {Function} func 遍历函数
         * @param {Object} [scope] 函数域
         * @example list.reverseEach(function(item) {
         *     console.log(item);
         * });
         */
        reverseEach(func: (item: any, index?: number) => void, scope?: any): void;

        /**
         * 设置索引处的元素
         * @param {number} index 索引，如果此索引处存在元素则将其替换
         * @param {Object} item 新元素
         */
        set(index: number, item: any): any;

        /**
         * 获取集合中的元素数
         * @returns {number} 集合中的元素数
         */
        size(): number;

        /**
         * 提取集合中的部分元素组成一个新集合并返回
         * @param {number} start 开始索引(包含)
         * @param {number} end 结束索引(不包含)
         * @returns {List} 新集合
         */
        slice(start: number, end?: number): List;

        /**
         * 根据参数函数将元素排序
         * @param {Function} sortFunc 排序函数
         * @example 
         * list.sort(function(item1, item2) {
         *      returns item1.age > item2.age;
         * });
         * @returns {List} 自身
         */
        sort(sortFunc: any): List;

        /**
         * 删除集合的第一个元素，并返回第一个元素的值。
         * @returns {any} 被删除的元素
         */
        shift(): any;

        /**
         * 以matchFunc为过滤函数构建新的元素数组
         * @param {Function} [matchFunc] 过滤函数
         * @param {Object} [scope] 函数域
         * @example 
         * var array = list.toArray(function(item) {
         *    if (item.a('visible')) {
         *    	  returns true;
         *    }
         * });
         *
         * @returns {Array} 元素数组
         */
        toArray(mathFunc?: (item: any) => boolean, scope?: any): any[];

        /**
         * 以matchFunc为过滤函数构建新的元素集合
         * @param {Function} [matchFunc] 过滤函数
         * @param {Object} [scope] 函数域
         * @example 
         * var list = list.toList(function(item) {
         *     if (item.a('visible')) {
         *         returns true;
         *     }
         * });
         *
         * @returns {List} 元素集合
         */
        toList(mathFunc?: (item: any) => boolean, scope?: any): List

        /**
         * 重写js默认的toString
         * @returns {string}
         */
        toString(): string;

        /**
         * 向数组的开头添加一个或更多元素
         * @param {any} item 元素
         */
        unshift(item: any): void;

        length: number;

    }

    export class Data {

        [propName: string]: any;
        /**
         * 添加孩子节点
         * @param child 子元素
         * @param index 插入索引，为空则插入作为最后的孩子
         */
        addChild(child: Data, index?: number): void;

        /**
         * 增加 style 中 icons 属性
         * @param name 名称
         * @param icon icon 定义
         */
        addStyleIcon(name: string, icon: any): void;

        /**
         * 追加锚点矩阵
         */
        appendAnchorMatrix3d(): void;

        /**
         * 开启所在数据模型事务
         */
        beginTransaction(): void;

        /**
         * 结束所在数据模型事务
         */
        endTransaction(): void;

        /**
         * 删除所有孩子节点，
         */
        clearChildren(): void;

        /**
         * 删除所有孩子节点，并从数据模型移出
         */
        clearChildrenFromDataModel(): void;

        /**
         * 获取当前节点所在数据模型
         */
        dm(): DataModel;

        /**
         * 设置节点数据模型
         * @param dataModel 数据模型
         */
        dm(dataModel: DataModel): void;

        /**
         * 遍历所有子节点
         * @param func 遍历函数 (data, index) => \{\}
         * @param scope 作用域
         */
        eachChild(func: (data: Data, index?: number) => void, scope?: any): void;

        /**
         * 派发属性变化事件，可使用fp的简写方式
         * @param property 属性
         * @param oldValue 旧值
         * @param newValue 新值
         */
        firePropertyChange(property: string, oldValue: any, newValue: any): void;

        /**
         * 派发属性变化事件，firePropertyChange 方法的简写
         * @param property 属性
         * @param oldValue 旧值
         * @param newValue 新值
         */
        fp(property: string, oldValue: any, newValue: any): void;


        /**
         * 返回所有属性集合对象，当没设置过任何属性可能会返回 undefined
         */
        getAttrObject(): any;

        /**
         * 返回指定索引位置的孩子
         * @param {number} index 索引
         * @returns {Data} 索引对应的孩子
         */
        getChildAt(index: number): Data

        /**
         * 获取所有孩子节点
         * @returns {List} 孩子元素集合
         */
        getChildren(): List;

        /**
         * 获取类声明(构造函数)
         * @returns {Function} 类声明(构造函数)
         */
        getClass(): any;

        /**
         * 获取类全名，继承Data并希望序列化时应该重写此方法返回子类的类名字符串
         * @returns {string} 类全名
         */
        getClassName(): string;

        /**
         * 获取数据绑定对象
         * @returns {Object | undefined} 数据绑定对象
         */
        getDataBindings(): Object | undefined;

        /**
         * 获取所属的DataModel
         * @returns {DataModel} DataModel数据模型
         */
        getDataModel(): DataModel;

        /**
         * 获取显示名称，常作为Column和Property的列头和属性名称显示
         * @returns {string} 显示名称
         */
        getDisplayName(): string;

        /**
         * 获取小图标名称，常作为TreeView和ListView等组件上的节点小图标
         * @returns {string|Object} 图标名或矢量
         */
        getIcon(): string | any;

        /**
         * 获取唯一编号
         * @returns {number} 唯一编号
         */
        getId(): number;

        /**
         * 获取数据元素在GraphView组件中的图层位置
         * @default 0
         * @returns {string | number} 图层名
         */
        getLayer(): string | number;

        /**
         * 获取三维渲染层级, 配合 ht.Default 中的 getRenderLayerInfo 和 setRenderLayerInfo 使用
         * @returns {string | number}
         */
        getRenderLayer(): string | number;

        /**
         * 获取三维渲染层级掩码
         * @since 7.7.0
         * @returns {string | number}
         */
        getRenderLayerMask(): string | number;

        /**
         * 获取父元素
         * @returns {Data} 父元素
         Data.prototype.getParent  = ();
         */
        getParent(): Data;

        /**
         * 获取数据元素名
         * @returns {string} 名称
         */
        getName(): string;

        /**
         * 此函数返回一个map，决定序列化时哪些属性可被序列化，如果有自定义的get/set属性并且需要序列化，应该重写此方法
         * @example 
         * function(){
         *     returns {
         *         name: 1,
         *         displayName: 1,
         *         icon: 1,
         *         toolTip: 1,
         *         parent: 1,
         *         layer: 1,
         *         tag: 1,
         *         adjustChildrenToTop: 1
         *     };
         * }
         * @returns {Object} 需要被序列化的属性map
         */
        getSerializableProperties(): any;

        /**
         * 此函数返回一个map，决定序列化时哪些attr属性可被序列化，默认所有attr对象里的属性都会被序列化
         * @example 
         * function(){
         *     var name, map = ;
         *     for (name in this._attrObject) {
         *         map[name] = 1;
         *     }
         *     returns map;
         * }
         * @returns {Object} 需要被序列化的attr属性map
         */
        getSerializableAttrs(): any;

        /**
         * 此函数返回一个map，决定序列化时哪些样式可被序列化，默认所有样式都会被序列化
         * @example function(){
         *     var name, map = ;
         *     for (name in this._styleMap) {
         *         map[name] = 1;
         *     }
         *     returns map;
         * }
         * @returns {Object} 需要被序列化的样式map
         */
        getSerializableStyles(): any;

        /**
         * 设置attr属性, 有两个参数时相当于{@link Data#setAttr setAttr}
         * @param {string} name 属性名
         * @param {Object} [value] 属性值
         * @returns {Object}
         */
        a(name: string | any, value?: any): any;

        /**
         * 获取attr属性
         * @param {string} name 属性名
         * @returns {Object}
         */
        a<T = any>(name: string): T;

        /**
         * 获取或设置样式，仅有一个参数时相当于{@link Data#getStyle getStyle}，有两个参数时相当于{@link Data#setStyle setStyle}
         * @param {string} name 样式名
         * @param {Object} [value] 样式值
         * @returns {Object}
         */
        // s(name: string, value: any): any;
        s(p1: any, p2?: any): any;

        /**
        * 获取style属性
        * @param {String} name 样式名
        * @returns {Object}
        */
        s<T = any>(name: string): T;

        /**
         * 获取样式属性
         * @param {string} name 样式名
         * @returns {Object}
         */
        getStyle(name: string): any;
        /**
         * 设置样式
         * @param {string} name 样式名
         * @param {Object} value 样式值
         */
        setStyle(name: string, value: any): void;

        /**
         * 设置节点样式对象
         * @param styleMap 
         */
        setStyleMap(styleMap: any): void;
        /**
         * 获取attr属性
         * @param {string} name 属性名
         * @returns {Object}
         */
        getAttr(name: string): any;
        /**
         * 设置attr属性
         * @param {string} name 属性名
         * @param {Object} value 属性值
         */
        setAttr(name: string, value: any): void;

        /**
         * 获取图元内部样式映射信息
         * @returns {Object} 样式映射表
         */
        getStyleMap(): any;

        /**
         * 返回当前运行态前缀内容
         */
        getCurrentPrefix(): string;

        /**
         * 自动附加当前前缀，获得对应属性
         * @param name 
         */
        ca(name: string): any;

        /**
        * 自动附加当前前缀，设置对应属性
        * @param name 
        */
        ca(name: string, value: any): any;

        /**
         * 获取父类声明(构造函数)，继承类时可以用来调用父类构造或函数
         * @example 
         * function MyNode() {
         *      this.getSuperClass().call(this);//调用父类构造函数
         * }
         * ht.Default.def(MyNode, Data, {
         *    setName: function(name) {
         *    	this.getSuperClass().prototype.setName.call(this, name);//调用父类的setName函数
         *    	this._username = name;
         *    }
         * });
         *
         * @returns {Function} 父类声明(构造函数)
         */
        getSuperClass(): Function;

        /**
         * 获取标示号，可通过{@link DataModel#getDataByTag getDataByTag}快速查找
         * @returns {string} 标示号
         */
        getTag(): string;

        /**
         * 获取文字提示信息
         * @returns {string} 文字提示
         */
        getToolTip(): string;

        /**
         * 获取拓扑组件上的UI类
         * @returns {Function} UI类声明(构造函数)
         */
        getUIClass(): Function;

        /**
         * 获取3D组件上的UI类
         * @since 7.7.1
         * @returns {Function} UI类声明(构造函数)
         */
        get3dUIClass(): Function;

        /**
         * 判断是否有孩子
         * @returns {boolean} 是否有孩子
         */
        hasChildren(): boolean;

        /**
         * 强制触发属性变化事件通知界面更新
         */
        invalidate(): void;

        /**
         * GraphView点击图元会自动sendToTop，该属性决定是否对子图元也进行sendToTop操作
         * @returns {boolean} 是否将children自动sendToTop
         */
        isAdjustChildrenToTop(): boolean;

        /**
         * 判断自身是否为指定data的子孙
         * @param {Data} data 要对比的数据元素
         * @returns {boolean} 自身是否为指定data的子孙
         */
        isDescendantOf(data: Data): boolean;

        /**
         * 判断是否有孩子，同{@link Data#hasChildren hasChildren}
         * @returns {boolean} 是否有孩子
         */
        isEmpty(): boolean;

        /**
         * 判断自身是否为指定data的父亲
         * @param {Data} data 要对比的数据元素
         * @returns {boolean} 自身是否为指定data的父亲
         */
        isParentOf(data: Data): boolean;

        /**
         * 判断自身与指定data是否有父子或子孙关系
         * @param {Data} data 要对比的数据元素
         * @returns {boolean} 自身与指定data是否有父子或子孙关系
         */
        isRelatedTo(data: Data): boolean;

        /**
         * 强制触发属性变化事件通知界面更新，{@link Data#invalidate invalidate}的缩写
         */
        iv(): void;

        /**
         * 添加孩子时的回调函数，可重载做后续处理
         * @param {Data} child 新增加的孩子元素
         * @param {number} index 索引
         */
        onChildAdded(child: Data, index: number): void;

        /**
         * 删除孩子时的回调函数，可重载做后续处理
         * @param {Data} child 被删除的孩子元素
         * @param {number} index 索引
         */
        onChildRemoved(child: Data, index: number): void;

        /**
         * 改变父亲元素时的回调函数，可重载做后续处理
         * @param {Data} oldParent 旧的父元素
         * @param {Data} parent 新的父元素
         */
        onParentChanged(oldParent: Data, parent: Data): void;

        /**
         * 属性变化回调函数，可重载做后续处理
         * @param {Object} event 属性变化事件
         * @example //event格式：
         * {
         * 	   property: 'name',//发生变化的属性
         * 	   oldValue: 'oldValue',//旧值
         * 	   newValue: 'newValue',''新值
         * 	   data: data//发生变化的data
         * }
         *
         */
        onPropertyChanged(event: any): void;

        /**
         * 样式属性变化时会回调该函数，可重载做后续处理
         * @param {string} name 样式名
         * @param {Object} oldValue 旧的样式值
         * @param {Object} newValue 新的样式值
         */
        onStyleChanged(name: string, oldValue: any, newValue: any): void;

        /**
         * 删除指定孩子元素，内部会自动调用孩子元素的setParent
         * @param {Data} child 要删除的孩子元素
         */
        removeChild(child: Data): void;

        /**
         * 删除icon
         * @param {string} name 要删除的icon名
         */
        removeStyleIcon(name: string): void;

        /**
         * 从数据模型中移出
         */
        removeFromDataModel(): void;

        /**
         * GraphView点击图元会自动sendToTop，该属性决定是否对子图元也进行sendToTop操作
         * @param {boolean} adjustToTop 是否将children自动sendToTop
         */
        setAdjustChildrenToTop(adjustToTop: boolean): void;

        /**
         * 设置attr属性对象，该属性默认为空，用于存储用户业务信息
         * @param {Object} attrObject attr属性对象
         */
        setAttrObject(attrObject: any): void;

        /**
         * 设置显示名称，常作为Column和Property的列头和属性名称显示
         * @param {string}  displayName 显示名称
         */
        setDisplayName(displayName: string): void;

        /**
         * 设置数据绑定
         * @param dataBindings 数据绑定对象
         */
        setDataBindings(dataBindings: Object): void;

        /**
         * 设置小图标名称，常作为TreeView和ListView等组件上的节点小图标
         * @param {string|Object} icon 图标名或矢量
         */
        setIcon(icon: string | any): void;

        /**
         * 设置唯一编号，如果手工设置，一定要确保在data加入到DataModel之前设置并且唯一不重复
         * @param {string|number} id 唯一编号
         */
        setId(id: any): void;

        /**
         * 设置数据元素在GraphView组件中的图层位置
         * @param {string|number} layer 图层名
         */
        setLayer(layer?: string | number): void;

        /**
         * 设置节点的三维渲染层级，配合 ht.Default 中的 getRenderLayerInfo 和 setRenderLayerInfo 使用
         * @param layerName 
         */
        setRenderLayer(layerName: string | number): void;

        /**
         * 设置数据元素名称
         * @param {string} name 数据元素名称
         */
        setName(name: string): void;

        /**
         * 设置父元素
         * @param {Data} parent 父元素
         */
        setParent(parent: Data): void;

        /**
         * 设置标示号，可通过{@link DataModel#getDataByTag getDataByTag}快速查找
         * @param {string} tag 标示号
         */
        setTag(tag: string): void;
        /**
         * 设置文字提示信息
         * @param {string} toolTip 文字提示
         */
        setToolTip(toolTip: string): void;

        /**
         * 获取孩子元素总数
         * @returns {number} 孩子元素总数
         */
        size(): number;

        /**
         * 以matchFunc为过滤函数构建新的孩子元素集合
         * @param {Function} [matchFunc] 过滤函数
         * @param {Object} [scope] 函数域
         * @example 
         * var list = data.toChildren(function(child) {
         *     if (child.a('visible')) {
         *    	   returns true;
         *     }
         * });
         *
         * @returns {List} 孩子元素集合
         */
        toChildren(matchFunc?: Function, scope?: any): List;

        /**
         * 返回值作为TreeView和GraphView等组件上的图元文字标签，默认返回displayName||name信息
         * @returns {string} 文字标签
         */
        toLabel(): string;

        /**
         * 重写 js 默认的 toString, 优先返回 displayName|name，再者是 tag，如果displayName|name|tag都没有值，则返回 ID 
         * @returns {string} 数据名称/标签/ID
         */
        toString(): string;

        /**
         * 测试对应的渲染层级名是否被注册
         * @since 7.7.0
         * @param {string} layerName 渲染层级
         * @returns {boolean}
         */
        testRenderLayer(layerName: string): boolean;

        /**
         * 动画是否正在播放中
         * @since 7.7.0
         * @returns {boolean}
         */
        isAnimationPlaying(): boolean;

        /**
         * 获取节点的样式属性值。当前节点上没有这个属性值是会返回 undefined, 而 getStyle 方法会返回默认值
         * @since 7.7.0
         * @param name 样式
         */
        getOwnStyle(name: string): any;
    }

    export class Node extends Data {

        getImage(): string;

        /**
         * 获取当前图元代理的连线集合
         * @returns {List}
         */
        getAgentEdges(): List;

        /**
         * 获取吸附到自身的所有图元
         * @returns {List}
         */
        getAttaches(): List;

        /**
         * 获取图元四个角的实时坐标(包括旋转后的坐标)
         * @param {number} xPadding 水平方向padding
         * @param {number} yPadding 垂直方向padding
         * @example //返回值示例：
         * [
         *     {x: 0, y: 0},//左上
         *     {x: 100, y: 0},//右上
         *     {x: 100, y: 100},//右下
         *     {x: 0, y: 100}//左下
         * ]
         * @returns {Array} 四个角坐标，顺序为左上，右上，右下，左下
         */
        getCorners(xPadding: number, yPadding: number): Point[];

        /**
         * 获取图元中心在3D坐标系中的y坐标
         * @returns {number}
         */
        getElevation(): number;

        /**
         * 获取所有跟图元关联的连线(不包括代理的连线)
         * @returns {List}
         */
        getEdges(): List;

        /**
         * 获取欧拉旋转角
         */
        getEuler(): ht.Math.Euler;

        /**
        * 获取节点的局部旋转
        * 参数为空会创建一个新的欧拉角并返回；若传入一个欧拉角，会把结果输出到这个对象并返回
        * @param k 欧拉角
        */
        getLocalEuler(k?: ht.Math.Euler): ht.Math.Euler;

        /**
         * 设置节点的局部旋转
         * @param k 欧拉角
         */
        setLocalEuler(k: ht.Math.Euler): void;

        /**
         * 获取包括动态旋转（billboard 的 autorotate 属性作用下）在内的最终旋转
         */
        getFinalRotation3d(): Array<number>;

        /**
         * 获取包括动态缩放（billboard 的 fixSizeOnScreen 作用下）、scale、size在内的最终缩放
         */
        getFinalScale3d(): Array<number>;

        /**
         * 获取图元在2D拓扑中的高度，或3D拓扑中的z轴长度
         * @returns {number}
         */
        getHeight(): number;

        /**
         * 获取宿主图元，当图元吸附上宿主图元时，宿主移动或旋转时会带动所有吸附者
         * @returns {Data}
         */
        getHost(): Data;

        /**
         * 获取拓扑上展现的图片信息，在GraphView拓扑图中图片一般以position为中心绘制
         * @returns {Data}
         */
        getImage(): Data;

        /**
         * 获取所有跟节点关联的自环连线
         * @returns {List}
         */
        getLoopedEdges(): List;

        /**
         * 获取节点转换矩阵
         * @returns {ht.Math.Matrix2d}
         */
        getMatrix(): ht.Math.Matrix2d;

        /**
         * 获取节点转换四乘四的单位矩阵
         * @returns {ht.Math.Matrix4}
         */
        getMatrix4(): ht.Math.Matrix4;

        /**
         * 获取图元中心点坐标
         * @example //返回值示例：
         * {
         * 	   x: 0,
         * 	   y: 0
         * }
         *
         * @returns {Point}
         */
        getPosition(): Point;

        /**
         * 获取图元中心点在3D拓扑中的三维坐标
         * @returns {Array} 三维坐标数组，格式为[x, y, z]
         */
        getPosition3d(): number[];

        /**
         * 获取四元素
         * @returns {ht.Math.Quaternion}
         */
        getQuaternion(): ht.Math.Quaternion;

        /**
         * 获取图元的矩形区域(包括旋转)
         * @example 
         * //返回值示例：
         * {x: 0, y: 0, width: 100, height: 100}
         * @returns {Rect} 矩形区域
         */
        getRect(): Rect;

        /**
         * 以图元左上角为原点，获取图元的矩形区域(不包括旋转)
         * @example 
         * //返回值示例：
         * {x: -15, y: -15, width: 30, height: 30}
         * @returns {Rect} 矩形区域
         */
        getAnchorRect(): Rect;

        /**
         * 获取图元的旋转角度，围绕中心点顺时针旋转
         * @returns {number} 旋转角度(弧度制)
         */
        getRotation(): number;

        /**
         * 获取图元在3D拓扑中的三维旋转角度
         * @returns {Array} 三维旋转角度(弧度制)，格式为[x, y, z]，即[getRotationX(), -getRotation(), getRotationZ()]
         */
        getRotation3d(): number[];

        /**
         * 返回三维旋转模式<br>
         * 图元在3D拓扑中旋转时，先沿x轴旋转，再沿y轴旋转和先沿y轴旋转，再沿x轴旋转最后的结果是不一样的
         * @returns {string} 三维旋转模式，xyz|xzy|yxz|yzx|zxy|zyx
         */
        getRotationMode(): string;

        /**
         * 获取图元在3d拓扑中沿x轴的旋转角度(弧度制)
         * @returns {number}
         */
        getRotationX(): number;

        /**
         * 获取图元在3d拓扑中沿y轴的旋转角度(弧度制)
         * @returns {number}
         */
        getRotationY(): number;

        /**
         * 获取图元在3d拓扑中沿z轴的旋转角度(弧度制)
         * @returns {number}
         */
        getRotationZ(): number;

        /**
         * 获取缩放后的大小，格式如 \{ width, height \}
         */
        getScaledSize(): any;

        /**
         * 获取图元在2D拓扑中的尺寸(宽高)
         * @example //返回值示例：
         * {
         * 	   with: 100,
         * 	   height: 100
         * }
         * @returns {Object}
         */
        getSize(): Size2d;

        /**
         * 获取图元在3D拓扑中的尺寸(长宽高)
         * @returns {Array} 格式为[x, y, z]，即[getWidth(), getTall(), getHeight()]
         */
        getSize3d(): number[];

        /**
         * 获取代理的起始于该图元的连线
         * @returns {List}
         */
        getSourceAgentEdges(): List;

        /**
         * 获取跟图元关联的并起始于该图元的连线(不包括代理的连线)
         * @returns {List}
         */
        getSourceEdges(): List;

        /**
         * 获取图元在3D拓扑中的y轴长度
         * @returns {number}
         */
        getTall(): number;

        /**
         * 获取图元代理的结束于该图元的连线
         * @returns {List}
         */
        getTargetAgentEdges(): List;

        /**
         * 获取跟图元关联的并结束于该图元的连线(不包括代理的连线)
         * @returns {List}
         */
        getTargetEdges(): List;

        /**
         * 获取图元在2D拓扑中的宽度，或在3D拓扑中x轴的长度
         * @returns {number}
         */
        getWidth(): number;

        /**
         * 获取吸附点位置
         * @returns {Point} 返回吸附点的坐标
         */
        getAttachPosition(anchorX: number, anchorY: number, offsetX: number, offsetY: number): Point;

        /**
         * 当吸附宿主对象属性发生变化时回调该函数，可重载做后续处理
         * @param {Event} event 事件对象
         */
        handleHostPropertyChange(event: any): void;

        /**
         * 设置欧拉旋转角
         * @param euler 
         */
        setEuler(euler: ht.Math.Euler): void;

        /**
         * 设置节点缩放属性
         * @param x 只传一个参数时，可以使用 \{ x: 1, y: 1 \} 的格式
         * @param y 纵缩放
         */
        setScale(x: Point | number, y?: number): void;

        /**
         * 获取节点缩放属性
         * @returns {Point} 节点缩放属性
         */
        getScale(): Point;

        /**
        * 设置节点3d缩放属性
        * @param x 只传一个参数时，可以使用 [1, 1, 1] 的格式
        * @param y 纵缩放
        */
        setScale3d(x: Array<number> | number, y?: number, z?: number): void;

        /**
         * 获取节点3d缩放属性
         * @returns {Array} 3d 缩放属性
         */
        getScale3d(): Array<number>;

        /**
         * 设置横向缩放
         * @param scaleX 
         */
        setScaleX(scaleX: number): void;

        /**
         * 获取横向缩放
         * @returns {number} 横向缩放值
         */
        getScaleX(): number;

        /**
         * 设置纵向缩放
         * @param scaleY 纵向缩放值
         */
        setScaleY(scaleY: number): void;

        /**
         * 获取纵向缩放
         * @returns {number} 纵向缩放值
         */
        getScaleY(): number;

        /**
         * 设置三维中高度缩放
         * @param scaleTall 
         */
        setScaleTall(scaleTall: number): void;

        /**
         * 获取三维中高度缩放
         * @returns {number} 高度缩放值
         */
        getScaleTall(): number;

        /**
         * 设置节点锚点
         * @param x 只传一个参数时，可以使用 \{ x: 1, y: 1 \} 或 [1,1] 的格式
         * @param y 纵锚点，当第一个对象为对象或者数组时，这个参数当作 rectStable
         * @param rectStable 是否保持保持包围盒位置不变
         */
        setAnchor(x: Point | number | Array<number>, y?: number | boolean, rectStable?: boolean): void;

        /**
         * 获取节点锚点属性
         * @example //返回值示例：
         * {
         * 	   x: 0,
         * 	   y: 0
         * }
         * @returns {Point} 节点锚点
         */
        getAnchor(): Point;

        /**
         * 设置节点3d锚点属性
         * @param x
         * @param y
         * @param z
         * @param rectStable 是否保持包围盒区域不变
         * @returns 是否有更新
         */
        setAnchor3d(x: number, y: number, z: number, rectStable?: boolean): boolean;

        /**
         * 设置节点3d锚点属性
         * @param p3 [x, y, z]
         * @param rectStable 是否保持包围盒区域不变
         * @returns 是否有更新
         */
        setAnchor3d(p3: Array<number>, rectStable?: boolean): boolean;

        /**
         * 获取节点3d锚点属性
         */
        getAnchor3d(): Array<number>;

        /**
         * 设置横向锚点a
         * @param anchorX 
         */
        setAnchorX(anchorX: number): void;

        /**
         * 获取横向锚点
         * @returns {number} 横向锚点
         */
        getAnchorX(): number;

        /**
         * 设置纵向锚点
         * @param AnchorY 
         */
        setAnchorY(anchorY: number): void;

        /**
         * 获取纵向锚点
         * @returns {number} 纵向锚点
         */
        getAnchorY(): number;

        /**
         * 设置三维中高度锚点
         * @param anchorElevation 
         */
        setAnchorElevation(anchorElevation: number): void;

        /**
         * 获取三维中高度锚点
         * @returns {number} 高度锚点
         */
        getAnchorElevation(): number;

        /**
         * 获取节点 x 坐标
         * @returns {number} 节点 x 坐标
         */
        getX(): number;

        /**
         * 获取节点 y 坐标
         * @returns {number} 节点 y 坐标
         */
        getY(): number;

        /**
         * 设置节点 x 坐标
         * @param x 节点的 x 坐标
         */
        setX(x: number): void;

        /**
         * 设置节点 y 坐标
         * @param y 节点的 y 坐标
         */
        setY(y: number): void;

        /**
         * 获取全局坐标的四元素数据
         * @param quaternion
         * @returns {ht.Math.Quaternion} 四元素
         */
        getLocalQuaternion(quaternion: ht.Math.Quaternion): ht.Math.Quaternion;

        /**
         * 设置全局坐标的四元素数据
         * @param quaternion
         */
        setLocalQuaternion(quaternion: ht.Math.Quaternion): void;

        /**
         * 判断当前图元上是否有代理连线
         * @returns {boolean}
         */
        hasAgentEdges(): boolean;

        /**
         * 判断当前图元上是否有继承大小
         * @returns {boolean}
         */
        hasInheritedSize(): boolean;

        /**
         * 判断当前图元是否吸附到指定图元对象上
         * @param {Node} node 指定的图元
         * @returns {boolean}
         */
        isHostOn(node: Node): boolean;

        /**
         * 判断当前节点是否与传入节点互相吸附
         * @param node 
         * @returns {boolean}
         */
        isLoopedHostOn(node: Node): boolean;

        /**
         * 判断节点是否在矩形区域内
         * @param rect 矩形区域 
         * @returns {boolean}
         */
        isInRect(rect: Rect): boolean;

        /**
         * 执行布局
         * @param host 
         */
        layout(host: Node): void;

        /**
         * 三维中，将节点指定面朝向目标位置旋转，可理解为节点本身看向这个位置，可以选择是哪个面看向目标
         * @param target 目标位置
         * @param face 可以是 front|back|top|bottom|right|left , 默认是 front
         */
        lookAt(target: number[], face?: string): void;

        /**
         * 三维中，指定面节点看向某个方向
         * @param vec 方向量，以节点自身为坐标中心，如 [0, 1, 0] 是正上方
         * @param face 可以是 front|back|top|bottom|right|left , 默认是 front
         */
        lookAtDirection(vec: number[], face?: string): void;

        /**
         * 三维中，绕着原朝向 a 跟目标朝向 b 的法线旋转 ab 夹角
         * @param target 目标位置
         * @param face 可以是 front|back|top|bottom|right|left , 默认是 front
         */
        lookAtX(target: number[], face?: string): void;

        /**
         * 当吸附的宿主对象发生变化时回调该函数，可重载做后续处理
         * @param {Node} oldHost 旧的宿主
         * @param {Node} newHost 新的宿主
         */
        onHostChanged(oldHost: Node, newHost: Node): void;

        /**
         * 获取或设置设置图元中心点坐标，有两个参数时相当于{@link Node#setPosition setPosition}，没有参数时相当于{@link Node#getPosition getPosition}
         * @param {number} [x] x坐标
         * @param {number} [y] y坐标
         * @returns {Object} 坐标值，格式为: \{x: x, y: y \}
         */
        p(x: number | Point, y?: number): Object;

        /**
         * 获取或设置图元中心点在3D拓扑中的三维坐标，相当于{@link Node#setPosition3d setPosition3d}
         * @param {number} [x] x坐标
         * @param {number} [y] y坐标
         * @param {number} [z] z坐标
         * @returns {Array} 三维坐标数组，格式为[x, y, z]
         */
        p3(x: number | Array<number>, y?: number, z?: number): void;

        /**
         * 返回图元的三维坐标, 相当于{@link Node#getPosition3d getPosition3d}
         * @returns {Array} 三维坐标数组，格式为[x, y, z]
         */
        p3(): number[];

        /**
         * 获取或设置图元在3D拓扑中的三维旋转角度，相当于{@link Node#setRotation3d setRotation3d}
         * @param {number} [rotationX] 沿x轴的旋转角度(弧度制)
         * @param {number} [rotationY] 沿y轴的旋转角度(弧度制)
         * @param {number} [rotationZ] 沿z轴的旋转角度(弧度制)
         */
        r3(rotationX: number | number[], rotationY?: number, rotationZ?: number): void;

        /**
         * 获取图元在3D拓扑中的三维旋转角度，相当于{@link Node#getRotation3d getRotation3d}
         * @returns {Array} 三维旋转角度(弧度制)，格式为[x, y, z]，即[getRotationX(), -getRotation(), getRotationZ()]
         */
        r3(): number[];

        /**
         * 以指定的坐标为中心旋转图元
         * @param {number} x 指定x坐标
         * @param {number} y 指定y坐标
         * @param {number} angle 旋转角度(弧度制)
         */
        rotateAt(x: number, y: number, angle: number): void;

        /**
         * 获取或设置图元在3D拓扑中的尺寸，相当于{@link Node#setSize3d setSize3d}
         * @param {number} width x轴方向的长度
         * @param {number} tall y轴方向的长度
         * @param {number} height z轴方向的长度
         */
        s3(width: number | Array<number>, tall?: number, height?: number): void;

        /**
         * 获取或设置图元在3D拓扑中的尺寸，相当于{@link Node#getSize3d getSize3d}
         * @returns {Array} 格式为[x, y, z]，即[getWidth(), getTall(), getHeight()]
         */
        s3(): number[];

        /**
         * 设置图元中心在3D坐标系中的y坐标
         * @param {number} elevation y轴方向的坐标值
         */
        setElevation(elevation: number): void;

        /**
         * 设置图元在2D拓扑中的高度，或3D拓扑中的z轴长度
         * @param {number} height 2D拓扑中的高度，或3D拓扑中的z轴长度
         */
        setHeight(height: number): void;

        /**
         * 设置宿主图元，当图元吸附上宿主图元时，宿主移动或旋转时会带动所有吸附者
         * @param {Data} data 宿主图元
         */
        setHost(data: Data): void;

        /**
         * 设置拓扑上展现的图片信息，在GraphView拓扑图中图片一般以position为中心绘制
         * @param {string|Object} image 注册的图片名或url或矢量对象
         */
        setImage(image: string | Object): void;

        /**
         * 设置图元中心点坐标
         * @param {number} x x坐标
         * @param {number} y y坐标
         */
        setPosition(x?: number | Point, y?: number): void;

        /**
         * 设置图元中心点在3D拓扑中的三维坐标
         * @param {number} x x坐标
         * @param {number} y y坐标
         * @param {number} z z坐标
         */
        setPosition3d(x: number, y: number, z: number): void;

        /**
         * 设置四元素
         * @param quaternion 
         * @returns {Node}
         */
        setQuaternion(quaternion: ht.Math.Quaternion): Node;

        /**
         * 设置图元矩形区域
         * @param {number} x x坐标
         * @param {number} y y坐标
         * @param {number} width 宽度
         * @param {number} height 高度
         */
        setRect(x: number | Rect, y?: number, width?: number, height?: number): void;

        /**
         * 设置图元的旋转角度，围绕中心点顺时针旋转
         * @param {number} rotation 旋转角度(弧度制)
         */
        setRotation(rotation: number): void;

        /**
         * 设置图元在3D拓扑中的三维旋转角度
       * @param {number} [rotationX] 沿x轴的旋转角度(弧度制)
         * @param {number} [rotationY] 沿y轴的旋转角度(弧度制)
         * @param {number} [rotationZ] 沿z轴的旋转角度(弧度制)
         */
        setRotation3d(rotationX: number | number[], rotationY?: number, rotationZ?: number): void;

        /**
         * 设置三维旋转模式<br>
         * 图元在3D拓扑中旋转时，先沿x轴旋转，再沿y轴旋转和先沿y轴旋转，再沿x轴旋转最后的结果是不一样的
         * @param {string} rotationMode 旋转模式，可选值如下：
         * <ul>
         * <li>xyz:先进行x轴旋转，再进行y轴旋转，最后进行z轴旋转</li>
         * <li>xzy:先进行x轴旋转，再进行z轴旋转，最后进行y轴旋转</li>
         * <li>yxz:先进行y轴旋转，再进行x轴旋转，最后进行z轴旋转</li>
         * <li>yzx:先进行y轴旋转，再进行z轴旋转，最后进行x轴旋转</li>
         * <li>zxy:先进行z轴旋转，再进行x轴旋转，最后进行y轴旋转</li>
         * <li>zyx:先进行z轴旋转，再进行y轴旋转，最后进行x轴旋转</li>
         * </ul>
         */
        setRotationMode(rotationMode: string): void;

        /**
         * 设置图元在3D拓扑中沿x轴的旋转角度(弧度制)
         * @param {number} rotationX 旋转角度(弧度制)
         */
        setRotationX(rotationX: number): void;

        /**
         * 设置图元在3D拓扑中沿y轴的旋转角度(弧度制)
         * @param {number} rotationY 旋转角度(弧度制)
         */
        setRotationY(rotationY: number): void;

        /**
         * 设置图元在3D拓扑中沿z轴的旋转角度(弧度制)
         * @param {number} rotationZ 旋转角度(弧度制)
         */
        setRotationZ(rotationZ: number): void;

        /**
         * 设置图元在2D拓扑中的尺寸(宽高)
         * @param {number} width 宽度
         * @param {number} height 高度
         */
        setSize(width: number, height: number): void;

        /**
         * 设置图元在3D拓扑中的尺寸
         * @param {number} width x轴方向的长度
         * @param {number} tall y轴方向的长度
         * @param {number} height z轴方向的长度
         */
        setSize3d(width: number, tall: number, height: number): void;

        /**
         * 设置图元在3D拓扑中的y轴方向的长度
         * @returns {number} tall y轴方向的长度
         */
        setTall(tall: number): void;

        /**
         * 设置图元在3D拓扑中的x轴方向的长度
         * @returns {number} width x轴方向的长度
         */
        setWidth(width: number): void;

        /**
         * 在当前坐标的基础上增加x、y、z三个方向的平移值，{@link Node#translate3d translate3d}的缩写
         * @param {number} tx x轴方向的平移值
         * @param {number} ty y轴方向的平移值
         * @param {number} tz z轴方向的平移值
         */
        t3(tx: number, ty: number, tz: number): void;

        /**
         * 在当前坐标的基础上增加x、y两个方向的平移值
         * @param {number} tx x轴方向的平移值
         * @param {number} ty y轴方向的平移值
         */
        translate(tx: number, ty: number): void;

        /**
         * 在当前坐标的基础上增加x、y、z三个方向的平移值，{@link Node#t3 t3}的缩写
         * @param {number} tx x轴方向的平移值
         * @param {number} ty y轴方向的平移值
         * @param {number} tz z轴方向的平移值
         */
        translate3d(tx: number, ty: number, tz: number): void;

        /**
         * 相对 node 自身的坐标轴，以一个归一化的向量为方向，进行平移 
         * @param  direction 方向向量
         * @param  distance 平移距离
         * @example
         * axis = new ht.Math.Vector3(0, 1, 0).normalize().toArray();
         * node.translate3dBy( axis, 10 );
         */
        translate3dBy(direction: number[], distance: number): void;

        /**
         * 沿向量[0, 0, -1]平移
         * @param {number} distance 平移距离
         */
        translateBack(distance: number): void;

        /**
         * 沿向量[0, -1, 0]平移
         * @param {number} distance 平移距离
         */
        translateBottom(distance: number): void;

        /**
         * 沿向量[0, 0, 1]平移
         * @param {number} distance 平移距离
         */
        translateFront(distance: number): void;

        /**
         * 沿向量[-1, 0, 0]平移
         * @param {number} distance 平移距离
         */
        translateLeft(distance: number): void;

        /**
         * 沿向量[1, 0, 0]平移
         * @param {number} distance 平移距离
         */
        translateRight(distance: number): void;

        /**
         * 沿向量[0, 1, 0]平移
         * @param {number} distance 平移距离
         */
        translateTop(distance: number): void;

        /**
         * 将全局坐标转换为本地矢量坐标，得到结果需再加上 anchor * size
         * @param point 
         * @returns {Point}
         */
        toLocal(point: Point): Point;

        /**
         * 将矢量本地坐标转换为图纸全局坐标
         * @param point 
         * @returns {Point}
         */
        toGlobal(point: Point): Point;

        /**
         * 更新吸附于此节点的节点
         */
        updateAttach(): void;

        /**
         * 更新布局参数
         * @param host 宿主图元
         * @param params 
         */
        updateLayoutParameters(host: Node, params: any): void;

        /**
         * 无效视图
         * @since 7.7.0
         */
        invalidateView(): void;

        /**
        * 播放一个动画
        * @param animationName 动画名称
        * @param speed 浮点类型，播放动画的速度，可以是0，表示静止的动画,也可以可以是负数，表示反向播放
        * @param start 浮点类型，默认 0，动画的起始位置，可以是从中间开始播放动画
        * @param loop 循环模式，可以是 once / repeat / pingpong，默认 repeat
        * @returns {boolean} 
        */
        playAnimation(animationName: string, speed: number, start: number, loop: string): boolean;

        /**
         * 停止当前正在播放的动画
         * @since 7.7.0
         */
        stopAnimation(): void;

        /**
         * 暂停当前正在播放的动画
         * @since 7.7.0
         */
        pauseAnimation(): void;

        /**
         * 继续播放被暂停的动画
         * @since 7.7.0
         */
        resumeAnimation(): void;

        /**
         * 设置动画向前偏移一段时间
         * @since 7.7.0
         * @param shiftTime 单位秒
         */
        forwardAnimation(shiftTime: number): boolean;

        /**
         * 设置动画向后偏移一段时间
         * @since 7.7.0
         * @param shiftTime 单位秒
         */
        backwardAnimation(shiftTime: number): boolean;

        /**
         * 重置当前播放的动画的速度
         * @since 7.7.0
         * @param newSpeed 浮点类型，播放动画的速度，可以是0，表示静止的动画,也可以可以是负数，表示反向播放
         */
        changeCurrentAnimationSpeed(newSpeed: number): boolean;

        /**
         * 是否动画正在播放中
         * @since 7.7.0
         */
        isAnimationPlaying(): boolean;

        /**
         * 是否动画正在被暂停播放中
         * @since 7.7.0
         */
        isAnimationPaused(): boolean;

        /**
         * 获取所有的动画的详细信息
         * @since 7.7.0
         */
        getAnimations(): Array<Object>;

        /**
         * 获取这个节点有效的动画名列表
         * @since 7.7.0
         */
        getAnimationNames(): Array<string>;

        /**
         * 获取默认动画名字
         * @since 7.7.0
         */
        getDefaultAnimationName(): string;

        /**
         * 获取当前正在播放的动画的播放数据
         * @param {key} 可以为 time, name, loop, speed, duration 以及 空,key 为空的时候返回对象包含上述所有信息
         * @since 7.7.0
         */
        getCurrentAnimationState(key?: string): Object;

        /**
         * 注册材质，请参考材质手册
         * @since 7.7.0
         * @param {string} name 材质名
         * @returns {Object} material 材质信息
         */
        setMaterial(name: string, material: Object): void;

        /**
         * 获取材质，请参考材质手册
         * @since 7.7.0
         * @param {string} name 材质名
         * @returns {Object} 材质信息
         */
        getMaterial(name: string): void;

        /**
         * 相对 node 自身的坐标轴,以一个归一化的向量为轴，进行旋转
         * @param axis 旋转轴
         * @param radian 旋转弧度
         * @since 7.2.5
         * @example
         * axis = new ht.Math.Vector3(1, 0, 1).normalize();
         * node.rotateAroundAxis( axis, radian )
         */
        rotateAroundAxis(axis: ht.Math.Vector3, radian: number): void;

        /**
         * 相对世界的坐标轴,以一个归一化的向量为轴，进行旋转
         * @param axis 旋转轴
         * @param radian 旋转弧度
         * @since 7.2.5
         * @example
         * axis = new ht.Math.Vector3(1, 0, 1).normalize();
         * node.rotateAroundWorldAxis( axis, radian )
         */
        rotateAroundWorldAxis(axis: ht.Math.Vector3, radian: number): void;
    }

    export class Edge extends Data {
        constructor(source?: Node | Edge, target?: Node | Edge);

        /**
         * 判断目前是否可以设置为连线端点，无需调用，需要可重载此方法
         * @param data 目标
         * @param type 类型，为 source 或 target
         * @returns {boolean}
         */
        canSetSourceTarget(data: Data, type: string): boolean;

        /**
         * 判断当前图元上是否有代理连线
         * @returns {boolean}
         */
        hasAgentEdges(): boolean;

        /**
         * 触发连线分组合并展开
         */
        toggle(): void;

        /**
         * 获取当前图元代理的连线集合
         * @returns {List}
         */
        getAgentEdges(): List;

        /**
         * 获取连线组，起始和目标节点间有多条连线时才有值
         * @returns {EdgeGroup} 连线分组
         */
        getEdgeGroup(): EdgeGroup;

        /**
         * 获取当前连线在连线组内的索引
         * @returns {number} 索引
         */
        getEdgeGroupIndex(): number;

        /**
        * 获取代理的起始于该图元的连线
        * @returns {List}
        */
        getSourceAgentEdges(): List;

        /**
         * 获取跟图元关联的并起始于该图元的连线(不包括代理的连线)
         * @returns {List}
         */
        getSourceEdges(): List;

        /**
         * 获取图元代理的结束于该图元的连线
         * @returns {List}
         */
        getTargetAgentEdges(): List;

        /**
         * 获取跟图元关联的并结束于该图元的连线(不包括代理的连线)
         * @returns {List}
         */
        getTargetEdges(): List;


        /**
         * 获取当前连线所在的连线组中的连线数
         * @returns {number} 连线数
         */
        getEdgeGroupSize(): number;

        /**
         * 获取起始图元
         * @returns {Node} 起始图元
         */
        getSource(): Node;

        /**
         * 获取拓扑上连接的起始图元(代理)
         * @returns {Node} 起始图元(代理)
         */
        getSourceAgent(): Node;

        /**
         * 获取目标图元
         * @returns {Node} 目标图元
         */
        getTarget(): Node | Edge;

        /**
         * 获取拓扑上连接的目标图元(代理)
         * @returns {Node} 目标图元(代理)
         */
        getTargetAgent(): Node;

        /**
         * 获取所有跟节点关联的自环连线
         * @returns {List}
         */
        getLoopedEdges(): List;

        /**
         * 获取所有跟图元关联的连线(不包括代理的连线)
         * @returns {List}
         */
        getEdges(): List;

        /**
         * 获取当前连线是否为所在连线组的代理
         * @returns {boolean}
         */
        isEdgeGroupAgent(): boolean;

        /**
         * 判断当前连线在连线组中是否被隐藏
         * @returns {boolean}
         */
        isEdgeGroupHidden(): boolean;

        /**
         * 是否是自环(起始和目标是同一个图元)
         * @returns {boolean}
         */
        isLooped(): boolean;

        /**
         * 设置起始图元
         * @param {Node} source 起始图元
         */
        setSource(source: Node): void;

        /**
         * 设置目标图元
         * @param {Node} target 目标图元
         */
        setTarget(target: Node): void;

        /**
         * 注册材质，请参考材质手册
         * @since 7.7.0
         * @param {string} name 材质名
         * @returns {Object} material 材质信息
         */
        setMaterial(name: string, material: Object): void;

        /**
         * 获取材质，请参考材质手册
         * @since 7.7.0
         * @param {string} name 材质名
         * @returns {Object} 材质信息
         */
        getMaterial(name: string): void;
    }

    /**
     * 三维灯光
     */
    export class Light extends Node {
    }

    /**
     * 页签，用于加入TabView页签组件
     */
    export class Tab extends Data {

        constructor();

        /**
         * 获取页签被选中时呈现的视图组件
         */
        getView(): HTMLElement;

        /**
         * 页签是否可被关闭
         */
        isClosable(): boolean;

        /**
         * 页签是否被禁用
         */
        isDisabled(): boolean;

        /**
         * 设置页签是否可被关闭
         * @param v 
         */
        setClosable(v: boolean): void;

        /**
         * 设置页签是否被禁用
         * @param v 
         */
        setDisabled(v: boolean): void;

        /**
         * 设置页签被选中时呈现的视图组件
         * @param v 
         */
        setView(v: HTMLElement): void;

    }

    /**
     * 文本类，应用 style 中的 text 展示内容
     */
    export class Text extends Node {
        /**
         * 返回值作为TreeView和GraphView等组件上的图元文字标签，默认返回displayName||name信息
         * @returns {string} 文字标签
         */
        toLabel(): string;
    }

    /**
     * 点云，将一大堆需要重复展示的内容聚合起来，一次性绘制，提高页面的绘制性能,提供的相对应的样式如下
     * points.image点云节点上，展示的贴图，包括，rect / circle / 图片 / 矢量，该样式与 points.color 互斥，并且优先级高于 points.color 样式
     * points.color点云节点上，展示的颜色值，只有当未指定 points.image 样式时才生效
     * points.size点云节点展示的大小，这边要求点云设置的贴图大小，必须是正方形比例的贴图，如果贴图是非正方形，会被拉伸变形
     * points.transparent点云节点是否透明
     * points.opacity点云节点的透明度，取值范围 0 ~ 1
     */
    export class Points extends Node {
        /**
         * 设置点云节点的点位信息，参考 ht.Shape 的 Points 格式
         * @param points 格式为：[ \{ x: x1, e: y1, y: z1 \}, ... \{ x: xn, e: yn, y: zn \} ]
         */
        setPoints(points: Array<Object>): void;

        /**
         * 获取点云节点的点位信息
         * @returns {Array}
         */
        getPoints(): Array<Object>;

        /**
         * 更新某个具体位置的点位信息
         * @param index 要更新的点位下标
         * @param point 要更新的点位信息，格式为：\{ x: x, e: y, y: z \}
         */
        setPoint(index: number, point: Object): void;

        /**
         * 添加点信息
         * @param point 要更新的点位信息，格式为：\{ x: x, e: y, y: z \}
         */
        addPoint(point: Object): void;

        /**
         * 设置各个点的颜色信息
         * @param colors 各个点的颜色信息，格式为：[ '#000000', 'rgb(0, 0, 0)', 'rgba(1, 1, 1, 1)', ... ]
         */
        setColors(colors: Array<string>): void;

        /**
         * 获取各个点的颜色信息列表
         * @returns {Array}
         */
        getColors(): Array<string>;

        /**
         * 更新某个具体位置的点位颜色信息
         * @param index 更新的点位下标
         * @param color 更新点位的颜色值，如：#000000，rgb(0, 0, 0)， rgba(0, 0, 0, 1)
         */
        setPointColor(index: number, color: string): void;

        /**
         * 设置点云节点中，点对应的大小信息
         * @param sizes 各个点的大小信息，格式为：[ 2, 3, 4, 5, ... ]
         */
        setSizes(sizes: Array<number>): void;

        /**
         * 获取各个点的大小信息列表
         * @returns {Array}
         */
        getSizes(): Array<number>;

        /**
         * 更新某个具体位置的点位大小值
         * @param index 更新的点位下标
         * @param size 更新点位的大小值
         */
        setPointSize(index: number, size: number): void;

        /**
         * 设置各个点位的 uvoffset 信息
         * @param uvoffset 各个点位的贴图偏移信息，格式为：[ u1, v1, u2, v2, ..., un, vn ]
         */
        setUvoffsets(uvoffset: Array<number>): void;

        /**
         * 获取各个点位的 uvoffset 信息
         * @returns {Array}
         */
        getUvoffsets(): Array<number>;

        /**
         * 更新具体某个点位的 uvoffset 信息
         * @param index 更新的点位下表
         * @param offset 横线偏移值信息 | uvoffset 信息
         * @param offsetV? 纵向偏移值信息
         */
        setPointUvoffsets(index: number, offset: number | Array<number>, offsetV?: number): void;

        /**
         * 获取具体某个点位的信息
         * @param index 点位下标
         * @returns 具体某个点位的详细信息
         * \{
         *     size: number 大小信息
         *     color: string 颜色值
         *     local: Array<number> 点位对应的局部坐标信息
         *     world: Array<number> 点位对应的世界坐标信息
         * \}
         */
        getPointInfo(index: number): Object;
    }

    /**
     * 组图元类型，可以包含Node和其它孩子元素，可双击展开或关闭
     * @constructor
     * @extends Node
     */
    export class Group extends Node {
        /**
         * 判断Group对象是否处于展开状态
         * @returns {boolean}
         */
        isExpanded(): boolean;

        /**
         * 设置Group对象的展开关闭状态
         * @param {boolean} expanded 为true展开，false关闭
         */
        setExpanded(expanded: boolean): void;

        /**
         * 切换展开关闭状态
         */
        toggle(): void;

        /**
         * 获取指定直接点区域
         * @param child 
         * @returns {Rect}
         */
        getChildRect(child: Node): Rect;

        /**
         * 获取所有孩子节点的区域
         * @returns {Rect}
         */
        getChildrenRect(): Rect;
    }

    /**
     * 子网类
     */
    export class SubGraph extends Data {

    }


    export class Grid extends Node {
        /**
         * 获取单元格的矩形范围
         * @param rowIndex 行索引
         * @param columnIndex 列索引
         * @returns {Rect} 矩形范围
         */
        getCellRect(rowIndex: number, columnIndex: number): Rect;
    }

    /**
     * 多边形元素，由多点组合形成的多边形，如果不填充背景色，可作为折线或曲线
     * @constructor
     * @extends Node
     */
    export class Shape extends Node {
        /**
         * 增加点
         * @param {Object} point 坐标点
         * @param {number} [index] 索引，如果不指定索引则加到最后
         */
        addPoint(point: Object, index?: number): void;

        /**
         * 更新多边形，如当 points 数组属性变化时，可以通过此方法显示更新，可用简写 fs
         */
        fireShapeChange(): void;

        /**
         * 更新多边形，如当 points 数组属性变化时，可以通过此方法显示更新，fireShapeChange 的简写
         */
        fs(): void;

        /**
         * 计算Shape的长度
         * @param {number} [resolution] 曲线分段微分数，默认为12，数字越大计算结果越精确，同时也越耗费性能
         * @returns {number}
         */
        getLength(resolution?: number): number;

        /**
         * 获取点集合
         * @returns {List}
         */
        getPoints(): List;

        /**
         *  2D 点集合转换矩阵
         * @returns {ht.Math.Matrix2d}
         */
        getPointsMatrix2d(): ht.Math.Matrix2d;

        /**
        *  3D 点集合转换矩阵
        * @returns {ht.Math.Matrix4}
        */
        getPointsMatrix3d(): ht.Math.Matrix4;

        /**
         * 获取线段类型集合
         * @returns {List}
         */
        getSegments(): List;

        /**
         * 获取 shape 在三维中的 y 坐标
         * @returns {number}
         */
        getShapeElevation(): number;

        /**
         * 获取3D拓扑中的线段厚度，小于0时可实现类似地板的填充效果
         * @returns {number}
         */
        getThickness(): number;

        /**
         * 获取组件上的UI类
         * @returns {Function} UI类声明(构造函数)
         */
        get3dUIClass(): Function;


        /**
         * 是否闭合Shape
         * @returns {boolean}
         */
        isClosePath(): boolean;

        /**
         * 根据索引删除点
         * @param {number} index 索引
         */
        removePointAt(index: number): void;

        /**
         * 设置是否闭合Shape
         * @param {boolean} v
         */
        setClosePath(v: boolean): void;

        /**
         * 设置图元在2D拓扑中的高度，或3D拓扑中的z轴长度, 当值小于 0.00001 时用到
         * @param height 
         */
        setHeightForce(height: number): void;

        /**
         * 修改索引指向的点坐标
         * @param {number} index 索引
         * @param {Object} point 新坐标点
         */
        setPoint(index: number, point: Object): void;

        /**
         * 设置Shape的点
         * @param {List| Array} points
         */
        setPoints(points: List | Array<Object>): void;

        /**
         * 3D 上设置Shape的点
         * @param {List| Array} points
         */
        setPoints3d(points: List | Array<Object>): void;

        /**
         * 设置Shape的线段类型
         * @param {List} segments
         */
        setSegments(segments: List | Array<number>): void;

        /**
         * 设置3D拓扑中的线段厚度，小于0时可实现类似地板的填充效果
         * @param {number} thickness
         */
        setThickness(thickness: number): void;

        /**
         * 设置图元2D拓扑中的宽度，或3D拓扑中的z轴长度, 当值小于 0.00001 时用到
         * @param width 
         */
        setWidthForce(width: number): void;

        /**
         * 偏移所有点
         * @param x x 轴，
         * @param y y 轴，三维中对应 z 轴
         * @param e 高度，三维中对应 y 轴
         */
        shiftPoints(x?: number, y?: number, e?: number): void;

        /**
         * @param e 高度，三维中对应 y 轴
         */
        shiftPointsElevation(e: number): void;

        /**
         * 构建一个新的Shape点集合并返回
         * @returns {List}
         */
        toPoints(): List;

        /**
         * 构建一个新的线段类型集合并返回
         * @returns {List}
         */
        toSegments(): List;
    }

    export class Polyline extends Shape {

    }

    /**
     * Block 可以将所有孩子节点区域结合，形成一个虚拟的节点，本身不绘制内容，但是显示隐藏、大小、旋转变化会影响其子节点
     */
    export class Block extends Node {
        /**
         * 是否可以点击穿透，当选中时再次选择可以选择其子节点，当 block 本身不可选中时则可以直接选中子节点
         * @returns {boolean}
         */
        isClickThroughEnabled(): boolean;

        /**
         * 是否同步大小
         * @returns {boolean}
         */
        isSyncSize(): boolean;

        /**
         * 设置是否可点击穿透，为 true 当选中时再次选择可以选择其子节点，当 block 本身不可选中时则可以直接选中子节点
         * @param enable 
         */
        setClickThroughEnabled(enable: boolean): void;

        /**
         * 设置是否同步大小
         * @param syncSize 
         */
        setSyncSize(syncSize: boolean): void;

        /**
         * 获取缩放模式
         * @returns {string}
         */
        getScaleMode(): string;

        /**
         * 设置缩放模式
         */
        setScaleMode(): void;

        /**
         * 根据孩子节点更新节点属性
         */
        updateFromChildren(): void;
    }

    export class RefGraph extends Block {
        /**
         * 设置引用图纸地址
         * @param ref 
         */
        setRef(ref: string): void;

        /**
         * 获取引用图纸地址
         * @returns {string}
         */
        getRef(): string;

        /**
         * 更新引用
         */
        updateRef(): void;

        /**
         * 检查待处理的更新信息
         */
        checkPendingUpdateInfo: void;

    }



    /**
     * 连线分组
     * @constructor
     */
    export class EdgeGroup {
        /**
         * 提供一个回调函数遍历此分组的所有连线
         * @param {Function} func 遍历函数
         * @param {Object} [scope] 函数域
         * @example 
         * edgeGroup.each(function(edge) {
         *     console.log(edge);
         * });
         */
        each(func: (edge: Edge, index?: number) => void, scope?: any): void;

        /**
         * 提供一个回调函数遍历相同起始和目标图元之间其它分组中的连线
         * @param {Function} func 遍历函数
         * @param {Object} [scope] 函数域
         * @example 
         * edgeGroup.eachSiblingEdge(function(edge) {
         *     console.log(edge);
         * });
         */
        eachSiblingEdge(func: (edge: Edge, index?: number) => void, scope?: any): void;

        /**
         * 根据索引获取分组中的连线
         * @param {number} index 索引
         * @returns {Edge}
         */
        get(index: number): void;

        /**
         * 获取分组中所有连线
         * @returns {List}
         */
        getEdges(): List;

        /**
         * 获取相同起始和目标图元之间的其它分组
         * @returns {List}
         */
        getSiblings(): List;

        /**
         * 获取参数连线在分组中的索引
         * @param {Edge} edge 连线
         * @returns {number}
         */
        indexOf(edge: Edge): number;

        /**
         * 获取分组中的连线数量
         * @returns {number}
         */
        size(): number;

    }
    /**
     * 选择模型管理DataModel模型中Data对象的选择状态，
     * 每个DataModel对象都内置一个SelectionModel选择模型，
     * 控制这个SelectionModel即可控制所有绑定该DataModel的视图组件的对象选择状态，
     * 这意味着共享同一DataModel的组件默认就具有选中联动功能。<br>
     * 如果希望某些组件不与其他组件选中联动，
     * 可通过调用view.setSelectionModelShared(false)，
     * 这样该view将创建一个专属的SelectionModel实例。
     * @constructor
     */
    export class SelectionModel {
        /**
         * 增加自身属性变化事件监听器
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
         */
        addPropertyChangeListener(listener: Function, scope?: any, ahead?: boolean): void;

        /**
         * 增加自身属性变化事件监听器，{@link SelectionModel#addPropertyChangeListener addPropertyChangeListener}的缩写
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
         */
        mp(listener: Function, scope?: any, ahead?: boolean): void;

        /**
         * 删除自身属性变化事件监听器
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         */
        removePropertyChangeListener(listener: Function, scope?: any): void;

        /**
         * 删除自身属性变化事件监听器，{@link SelectionModel#removePropertyChangeListener removePropertyChangeListener}的缩写
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         */
        ump(listener: Function, scope?: any): void;


        /**
         * 增加监听器，监听选中变化事件
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
         * @example 
         * dataModel.addSelectionChangeListener(function(event) {
         *      //event格式：
         *      {
         *      	kind: "set",//事件类型set|remove|append|clear
         *      	datas: datas,//包含所有选中状态变化的数据元素，之前选中现在取消选中，和之前没选中现在被选中的数据元素
         *      }
         * });
         */
        addSelectionChangeListener(listener: Function, scope?: any, ahead?: boolean): void;

        /**
         * 增加监听器，监听选中变化事件，{@link SelectionModel#addSelectionChangeListener addSelectionChangeListener}的缩写
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
         * @example 
         * dataModel.ms(function(event) {
         *      //event格式：
         *      {
         *      	kind: "set",//事件类型set|remove|append|clear
         *      	datas: datas,//包含所有选中状态变化的数据元素，之前选中现在取消选中，和之前没选中现在被选中的数据元素
         *      }
         * });
         */
        ms(listener: Function, scope?: any, ahead?: boolean): void;

        /**
         * 删除监听选中变化事件的监听器
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         */
        removeSelectionChangeListener(listener: Function, scope?: any): void;

        /**
         * 删除监听选中变化事件的监听器，{@link SelectionModel#removeSelectionChangeListener removeSelectionChangeListener}的缩写
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         */
        ums(listener: Function, scope?: any): void;

        /**
         * 追加选中一个或多个数据元素，参数可为单个数据元素，也可为List或Array数组
         * @param {Data|List|Array} datas 数据元素
         */
        appendSelection(datas: Data | List | Data[]): void;

        /**
         * 追加选中一个或多个数据元素，参数可为单个数据元素，也可为List或Array数组，{@link SelectionModel#appendSelection appendSelection}的缩写
         * @param {Data|List|Array} datas 数据元素
         */
        as(datas: Data | List | Data[]): void;

        /**
         * 取消所有选中数据元素
         */
        clearSelection(): void;

        /**
         * 取消所有选中数据元素，{@link SelectionModel#clearSelection clearSelection}的缩写
         */
        cs(): void;

        /**
         * 判断data对象是否被选中
         * @param {Data} data 要判断的data对象
         * @returns {boolean} 是否选中
         */
        contains(data: Data): boolean;

        /**
         * 判断data对象是否被选中，{@link SelectionModel#contains contains}的缩写
         * @param {Data} data 要判断的data对象
         * @returns {boolean} 是否选中
         */
        co(data: Data): boolean;

        /**
         * 获取{@link SelectionModel#getDataModel getDataModel}的缩写
         */
        dm(): DataModel;

        /**
         * 设置数据模型 {@link SelectionModel#getDataModel getDataModel}的缩写
         * @returns {DataModel} dataModel
         */
        dm(dataModel: DataModel): void;

        /**
         * 获取{@link DataModel DataModel}
         * @returns {DataModel} dataModel
         */
        getDataModel(): DataModel;

        /**
         * 提供一个回调函数遍历此选中模型
         * @param {Function} func 遍历函数
         * @param {Object} [scope] 函数域
         * @example 
         * selectionModel.each(function(data) {
         *     console.log(data: Data);
         * });
         */
        each(func: (data: Data, index?: number, selecticonList?: List) => void, scope?: any): void;

        /**
         * 返回首个被选中的数据元素，如果没有选中数据元素则返回空
         * @returns {Data} 首个被选中的数据元素
         */
        getFirstData(): Data;

        /**
         * 返回首个被选中的数据元素，如果没有选中数据元素则返回空，此方法是{@link SelectionModel#getFirstData getFirstData}的缩写
         * @returns {Data} 首个被选中的数据元素
         */
        fd(): Data;

        /**
         * 返回最后被选中的数据元素，如果没有选中数据元素则返回空
         * @returns {Data} 最后被选中的数据元素
         */
        getLastData(): Data;

        /**
         * 返回最后被选中的数据元素，如果没有选中数据元素则返回空，{@link SelectionModel#getLastData getLastData}的缩写
         * @returns {Data} 最后被选中的数据元素
         */
        ld(): Data;

        /**
         * 返回选中过滤器函数<br>
         * 有些数据元素不希望被用户选中，可以通过设置此过滤器实现
         * @returns {Function} 选中过滤器函数
         */
        getFilterFunc(): void;

        /**
         * 设置选中过滤器函数<br>
         * 有些数据元素不希望被用户选中，可以通过设置此过滤器实现
         * @param {Function} func 选中过滤器函数
         * @example //禁止选中name为test的数据元素
         * selectionModel.setFilterFunc(function(data) {
         *     if (data.getName() === 'test') {
         *     	   returns false;
         *     } else {
         *  	   returns true;
         *     }
         * });
         */
        setFilterFunc(func: Function): void;

        /**
         * 获取所有被选中数据元素集合，注意不可直接对返回的集合进行增删操作，
         * 如果需要增删操作，应使用toSelection方法
         * @returns {List} 被选中的数据元素集合
         */
        getSelection(): List;

        /**
         * 获取所有被选中数据元素集合，注意不可直接对返回的集合进行增删操作，
         * 如果需要增删操作，应使用toSelection方法
         * @returns {List} 被选中的数据元素集合
         */
        toSelection(matchFunc: Function, scope?: any): List;

        /**
         * 以matchFunc为过滤函数构建新的元素集合并返回
         * @param {Function} [matchFunc] 过滤函数
         * @param {Object} [scope] 函数域
         * @returns {List} 元素集合
         */
        setSelection(datas: List | Data | any[]): List;

        /**
         * 设置选中数据元素，参数可为单个数据元素，也可为List或Array数组，{@link SelectionModel#setSelection setSelection}的缩写
         * @param {Data|List|Array} datas 数据元素
         */
        ss(datas: List | Data | ht.Data[]): List;

        /**
         * 获取选中模式
         * @default multiple
         * @returns {string} none|single|multiple
         */
        getSelectionMode(): string;

        /**
         * 设置选中模式，可选值：
         * <ul>
         * <li>none:不可选中</li>
         * <li>single:只能选中一个数据元素</li>
         * <li>multiple:可以选中多个数据元素</li>
         * </ul>
         * @default multiple
         * @param {string} mode 选中模式
         */
        setSelectionMode(mode: string): void;

        /**
         * 判断是否有选中的数据元素
         * @returns {boolean}
         */
        isEmpty(): boolean;

        /**
         *
         * 判断数据元素是否可被选中
         * @param {Data} data 要判断的数据元素
         * @returns {boolean}
         */
        isSelectable(data: Data): boolean;

        /**
         * 取消选中数据元素，参数可为单个数据元素，也可为List或Array数组
         * @param {Data|List|Array} datas 数据元素
         */
        removeSelection(datas: Data | List | Data[]): void;

        /**
         * 取消选中数据元素，参数可为单个数据元素，也可为List或Array数组，{@link SelectionModel#removeSelection removeSelection}的缩写
         * @param {Data|List|Array} datas 数据元素
         */
        rs(datas: Data | List | Data[]): void;

        /**
         * 选中DataModel中的所有数据元素
         */
        selectAll(): void;

        /**
         * 选中DataModel中的所有数据元素，{@link SelectionModel#selectAll selectAll}的缩写
         */
        sa(): void;

        /**
         * 获取选中模型中数据元素的个数
         * @returns {number}
         */
        size(): number;

    }

    /**
    * 数据模型
    */
    export class DataModel {

        /**
         * 设置环境光模式
         * @param type new / legacy 两种模式
         */
        setEnvmapType(type: any): void;

        /**
         * 获取环境光模式
         * @returns {string} new / legacy 两种模式
         */
        getEnvmapType(): string;

        /**
         * 设置attr属性
         * @param {string} name 属性名
         * @param {Object} [value] 属性值
         * @returns {Object}
         */
        a(name: string, value: any): void;

        /**
         * 获取attr属性
         * @param {string} name 属性名
         * @param {Object} [value] 属性值
         * @returns {Object}
         */
        a(name: string): any;

        /**
         * 设置属性
         * @param obj 
         */
        a(obj: Object): void;

        /**
         * 增加数据元素
         * @param {Data} data 数据元素
         * @param {number} [index] 插入索引
         */
        add(data: Data, index?: number): void;

        /**
         * 增加一条记录
         * @param action 
         */
        addHistory(action: any): void;

        /**
         * 添加调度任务
         * @param task 调度任务对象
         */
        addScheduleTask(task: ScheduleTask): void;

        /**
         * 增加序列化监听
         * @param listener 
         * @param scope 
         * @param ahead 
         */
        addSerializeListener(listener: Function, scope?: any, ahead?: boolean): void;

        /**
         * 将节点往前一级，即数组下标往后一级
         * @param data 对应节点
         */
        bringForward(data: Data): void;

        /**
         * 将节点置顶，即数组下标移至最后
         * @param data 
         */
        bringToFront(data: Data): void;

        /**
         * 将选中的节点往前移动一级，即数组下标往后一级
         * @param sm 选择模型，若不传则使用数据模型自带的
         */
        bringSelectionForward(sm?: SelectionModel): void;

        /**
         * 将选中节点页面中置顶，即数组下标移至最后
         * @param sm 选择模型，若不传则使用数据模型自带的
         */
        bringSelectionToFront(sm?: SelectionModel): void;

        /**
         * 清空所有历史记录
         */
        clearHistoryManager(): void;

        /**
         * 禁用撤销重做功能
         */
        disableHistoryManager(): void;

        /**
         * 启用撤销重做功能
         */
        enableHistoryManager(): void;

        /**
         * 派发属性变化事件，可使用fp的简写方式
         * @param property 属性
         * @param oldValue 旧值
         * @param newValue 新值
         */
        firePropertyChange(property: string, oldValue: any, newValue: any): void;

        /**
         * 主动派发序列化事件
         * @param event 
         */
        fireSerializeEvent(event: any): void;

        /**
         * 派发属性变化事件，firePropertyChange 方法的简写
         * @param property 属性
         * @param oldValue 旧值
         * @param newValue 新值
         */
        fp(property: string, oldValue: any, newValue: any): void;

        /**
         * 获取背景颜色，这一属性在部分视图组件中生效
         * @returns {string} 背景色
         */
        getBackground(): string;

        /**
         * 获取类声明(构造函数)
         * @returns {Function} 
         */
        getClass(): Function;

        /**
         * 获取类全名
         * @returns {string}
         */
        getClassName(): string;

        /**
         * 获取父类声明(构造函数)，继承类时可以用来调用父类构造或函数
         * @returns {Function}
         */
        getSuperClass(): Function;

        /**
         * 获取环境光贴图
         * @returns {any} 没有设置环境光的情况下会返回 undefined, 旧模式下返回 string, 新模式下返回 Array
         */
        getEnvmap(): any;

        /**
         * 获取全屏的数据
         * @returns {Array<any>}
         */
        getFullscreenDatas(): Array<any>;

        /**
        * 获取拓扑中已定义的层
        * @returns {Array}
        */
        getLayers(): Array<any>;

        /**
         * 移除序列化监听
         * @param listener 
         * @param scope 
         */
        removeSerializeListener(listener: Function, scope?: any): void;

        /**
         * 增加数据模型增删变化事件监听器
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
         * @example 
         * dataModel.addDataModelChangeListener(function(event) {
         *      //event格式：
         *      {
         *      	kind: "add"|"remove"|"clear",//事件类型
         *      	data: data//事件相关data
         *      }
         * });
         */
        addDataModelChangeListener(listener: Function, scope?: any, ahead?: boolean): void;

        /**
         * 增加数据模型增删变化事件监听器，{@link DataModel#addDataModelChangeListener addDataModelChangeListener}的缩写
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
         * @example 
         * dataModel.mm(function(event) {
         *      //event格式：
         *      {
         *      	kind: "add"|"remove"|"clear",//事件类型
         *      	data: data//事件相关data
         *      }
         * });
         */
        mm(listener: Function, scope?: any, ahead?: boolean): void;

        /**
         * 增加模型中Data元素属性变化事件监听器
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
         * @example 
         * dataModel.addDataPropertyChangeListener(function(event) {
         *      //event格式：
         *      {
         *      	property: "name",//发生变化的属性
         *      	data: data,//属性发生变化的data
         *      	oldValue: 0,//旧值
         *      	newValue: 1//新值
         *      }
         * });
         */
        addDataPropertyChangeListener(listener: Function, scope?: any, ahead?: boolean): void;

        /**
         * 增加模型中Data元素属性变化事件监听器，{@link DataModel#addDataPropertyChangeListener addDataPropertyChangeListener}的缩写
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
         * @example 
         * dataModel.md(function(event) {
         *      //event格式：
         *      {
         *      	property: "name",//发生变化的属性
         *      	data: data,//属性发生变化的data
         *      	oldValue: 0,//旧值
         *      	newValue: 1//新值
         *      }
         * });
         */
        md(listener: Function, scope?: any, ahead?: boolean): void;


        /**
         * 增加监听器，监听Data在DataModel中的层次(用于TreeView、TreeTableView等)变化事件
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
         * @example 
         * dataModel.addHierarchyChangeListener(function(event) {
         *      //event格式：
         *      {
         *      	data: data,//事件相关Data
         *      	oldIndex: 0,//旧层次
         *      	newIndex: 1//新层次
         *      }
         * });
         */
        addHierarchyChangeListener(listener: Function, scope?: any, ahead?: boolean): void;

        /**
         * 增加监听器，监听Data在DataModel中的层次(用于TreeView、TreeTableView等)变化事件，{@link DataModel#addHierarchyChangeListener addHierarchyChangeListener}的缩写
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
         * @example 
         * dataModel.mh(function(event) {
         *      //event格式：
         *      {
         *      	data: data,//事件相关Data
         *      	oldIndex: 0,//旧层次
         *      	newIndex: 1//新层次
         *      }
         * });
         */
        mh(listener: Function, scope?: any, ahead?: boolean): void;

        /**
         * 增加监听器，监听Data在DataModel中的索引(用于拓扑组件)变化事件
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
         * @example 
         * dataModel.addIndexChangeListener(function(event) {
         *      //event格式：
         *      {
         *      	data: data,//事件相关Data
         *      	oldIndex: 0,//旧索引
         *      	newIndex: 1//新索引
         *      }
         * });
         */
        addIndexChangeListener(listener: Function, scope?: any, ahead?: boolean): void;

        /**
         * 增加自身属性变化事件监听器，{@link DataModel#addPropertyChangeListener addPropertyChangeListener}的缩写
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
         */
        mp(listener: Function, scope?: Object, ahead?: boolean): void;
        /**
         * 增加自身属性变化事件监听器
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
         */
        addPropertyChangeListener(listener: Function, scope?: Object, ahead?: boolean): void;

        /**
         * 移除自身属性变化事件监听器，{@link DataModel#addPropertyChangeListener removePropertyChangeListener}的缩写
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         */
        ump(listener: Function, scope?: Object): void;

        /**
         * 移除自身属性变化事件监听器
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         */
        removePropertyChangeListener(listener: Function, scope?: Object): void;

        /**
        * 以树结构反向顺序遍历Data对象
        * @param {Function} func 遍历函数
        * @param {Data} [data] 遍历起点元素
        * @param {Object} [scope] 函数域
        */
        reverseEachByHierarchical(func: (data: Data) => void, data: Data, scope?: any): void;

        /**
         * 类似数据库里开启事务，从beginTransaction()到endTransaction()之间所有的修改可被一次性撤销或重做
         */
        beginTransaction(): void;

        /**
         * 删除容器中所有Data对象，该操作一次性清空，没有逐个remove的过程，不会影响Data父子关系
         */
        clear(): void;

        /**
         * 判断容器是否包含该data对象
         * @param {Data} data 要判断的数据元素
         * @returns {boolean} 容器是否包含参数data
         */
        contains(data: ht.Data): boolean;

        /**
         * 反序列化数据到数据模型
         * @param {string} json 要被反序列化的json字符串
         * @param {Data} rootParent 指定反序列化的数据元素的父元素
         * @param {boolean} setId 反序列化后的数据元素是否保留原id
         * @returns {List} 被反序列化的数据元素集合
         */
        deserialize(json: string | Object, rootParent?: Data, setId?: boolean): List;

        /**
         * 提供一个回调函数遍历此容器
         * @param {Function} func 遍历函数
         * @param {Object} [scope] 函数域
         * @example 
         * dataModel.each(function(data) {
         *     console.log(data: Data);
         * });
         */
        each(func: (data: Data, index?: number, list?: List) => void, scope?: any): void;

        /**
         * 以data为起始深度优先遍历Data对象
         * @param {Function} func 遍历函数
         * @param {Data} [data] 遍历起点元素
         * @param {Object} [scope] 函数域
         */
        eachByDepthFirst(func: (data: Data) => void, data?: Data, scope?: any): void;

        /**
         * 以data为起始广度优先遍历Data对象
         * @param {Function} func 遍历函数
         * @param {Data} [data] 遍历起点元素
         * @param {Object} [scope] 函数域
         */
        eachByBreadthFirst(func: (data: Data) => void, data?: Data, scope?: any): void;

        /**
         * 以树结构顺序遍历Data对象
         * @param {Function} func 遍历函数
         * @param {Data} [data] 遍历起点元素
         * @param {Object} [scope] 函数域
         */
        eachByHierarchical(func: (data: Data) => void, data?: Data, scope?: any): void;

        /**
         * 类似数据库里开启事务，从beginTransaction()到endTransaction()之间所有的修改可被一次性撤销或重做
         */
        endTransaction(): void;

        /**
         * 获取attr属性
         * @param {string} name 属性名
         * @returns {Object|undefined}
         */
        getAttr(name: string): Object | undefined;

        /**
         * 设置attr属性
         * @param {string} name 属性名
         * @param {Object} value 属性值
         */
        setAttr(name: string, value: any): void;

        /**
         * 获取attr属性对象，该属性默认为空，用于存储用户业务信息
         * @returns {Object} attr属性对象
         */
        getAttrObject(): Object;

        /**
         * 将节点往后一级，即数组下标往前一级
         * @param data 对应节点
         */
        sendBackward(data: Data): void;

        /**
         * 将节点置底，即数组下标移至开头
         * @param data 
         */
        sendToBack(data: Data): void;

        /**
         * 将选中的节点往后移动一级，即数组下标往前一级
         * @param sm 选择模型，若不传则使用数据模型自带的
         */
        sendSelectionBackward(sm?: SelectionModel): void;

        /**
         * 将选中节点页面中置底，即数组下标移至开头
         * @param sm 选择模型，若不传则使用数据模型自带的
         */
        sendSelectionToBack(sm?: SelectionModel): void;

        /**
         * 设置attr属性对象，该属性默认为空，用于存储用户业务信息
         * @param {Object} attrObject attr属性对象
         */
        setAttrObject(attrObject: Object): void;

        /**
         * 根据id快速查找Data对象，模型内部维护着一个id->data的映射表，因此查找速度比遍历方式快
         * @param {string|number} id 要查找的id
         * @returns {Data} 查找到的Data
         */
        getDataById(id: string | number): Data;

        /**
         * 根据tag快速查找，模型内部维护着一个tag->data的映射表，因此查找速度比遍历方式快
         * @param {string|number} tag 要查找的tag
         * @returns {Data} 查找到的Data
         */
        getDataByTag(tag: string | number): Data;

        /**
         * 获取所有添加到容器的Data数据集合
         * @returns {List}
         */
        getDatas(): List;

        /**
         * 获取名字
         * @returns {string}
         */
        getName(): string;

        /**
         * 获取历史管理器
         * @returns {HistoryManager}
         */
        getHistoryManager(): HistoryManager;

        /**
         * 获取后处理相关数据，后处理是 Bloom / Dof / 色彩饱和度
         * @returns {any}
         */
        getPostProcessingData(): any;

        /**
         * 获取镜反射对象 
         * @returns {any}
         */
        getReflectors(): any;

        /**
         * 获取所有parent为空的Data对象
         * @returns {List}
         */
        getRoots(): List;

        /**
         * 此函数返回一个map，决定序列化时哪些attr属性可被序列化，默认所有attr对象里的属性都会被序列化
         * @example 
         * function(){
         *     var name, map = ;
         *     for (name in this._attrObject) {
         *         map[name] = 1;
         *     }
         *     returns map;
         * }
         * @returns {Object} 需要被序列化的attr属性map
         */
        getSerializableAttrs(): Object;

        /**
         * 获取和data同父子层次的兄弟数组，如果data父亲为空，则返回dataModel.getRoots()
         * @param {Data} data 目标data
         * @returns {List}
         */
        getSiblings(data: Data): List;

        /**
         * 获取当前数据的 tag map 对象
         * @returns {any}
         */
        getTagMap(): any;

        /**
         * 默认的数据属性变更处理函数
         * @param event 
         */
        handleDataPropertyChange(event: any): void;

        /**
         * 是否自动调整data在容器中索引顺序
         * @returns {boolean}
         */
        isAutoAdjustIndex(): boolean;

        /**
         * 判断容器是否为空
         * @returns {boolean}
         */
        isEmpty(): boolean;

        /**
         * 获取是否树层次结构渲染
         * @returns {boolean}
         */
        isHierarchicalRendering(): boolean;

        /**
         * 是否正在序列化中
         * @returns {boolean}
         */
        isDeserializing(): boolean;

        /**
         * 移动data到同层兄弟数组中的下一个位置
         * @param {Data} data 要移动的数据元素
         */
        moveDown(data: Data): void;

        /**
         * 移动当前选中的数据元素到同层兄弟数组中的下一个位置
         * @param {SelectionModel} [sm] 要操作的选中模型，如果为空，使用dataModel自身绑定的选中模型
         */
        moveSelectionDown(sm: SelectionModel | null): void;

        /**
         * 移动当前选中的数据元素到同层兄弟数组的底部
         * @param {SelectionModel} [sm] 要操作的选中模型，如果为空，使用dataModel自身绑定的选中模型
         */
        moveSelectionToBottom(sm: SelectionModel | null): void;

        /**
         * 获取该容器的选择模型
         * @returns {SelectionModel}
         */
        getSelectionModel(): SelectionModel;

        /**
         * 移动当前选中的数据元素到同层兄弟数组的顶部
         * @param {SelectionModel} [sm] 要操作的选中模型，如果为空，使用dataModel自身绑定的选中模型
         */
        moveSelectionToTop(sm: SelectionModel | null): void;

        /**
         * 移动当前选中的数据元素到同层兄弟数组中的上一个位置
         * @param {SelectionModel} [sm] 要操作的选中模型，如果为空，使用dataModel自身绑定的选中模型
         */
        moveSelectionUp(sm: SelectionModel | null): void;

        /**
         * 移动数据元素到同层兄弟数组中的指定索引
         * @param {Data} data 要移动的数据元素
         * @param {number} newIndex 目标索引
         */
        moveTo(data: Data, newIndex: number): void;

        /**
         * 移动数据元素到同层兄弟数组的底部
         * @param {Data} data 要移动的数据元素
         */
        moveToBottom(data: Data): void;

        /**
         * 移动数据元素到同层兄弟数组的顶部
         * @param {Data} data 要移动的数据元素
         */
        moveToTop(data: Data): void;

        /**
         * 移动数据元素到同层兄弟数组中的上一个位置
         * @param {Data} data 要移动的数据元素
         */
        moveUp(data: Data): void;

        /**
         * 将指定节点移动至新下标位置
         * @param data 节点
         * @param newIndex 新下标
         * @param oldIndex 旧下标
         */
        moveToIndex(data: Data, newIndex: number, oldIndex?: number): void;

        /**
         * 数据元素添加的回调函数，可重载做后续处理
         * @param {Data} data 新添加的数据元素
         */
        onAdded(data: Data): void;

        /**
         * 数据元素属性变化回调函数，可重载做后续处理
         * @param {Data} data 发生变化的数据元素
         * @param {Object} e 事件信息
         */
        onDataPropertyChanged(data: Data, e: Object): void;

        /**
         * 历史记录发生变化时的回调，可以重载做额外处理
         */
        onHistoryManagerChanged(): void;

        /**
         * 数据元素删除时回调函数，可重载做后续处理
         * @param {Data} data 被删除的数据元素
         */
        onRemoved(data: Data): void;

        /**
         * 删除数据元素，该操作有以下副作用：
         * <ul>
         * <li>其子孙被递归从DataModel中删除</li>
         * <li>被断开父子关系data.setParent(null)</li>
         * <li>Edge类型通过edge.setSource(null)和data.setTarget(null)断开节点关系</li>
         * <li>Node类型会将其关联的连线从DataModel中删除</li>
         * <li>Node类型通过data.setHost(null)断开与宿主吸附节点关系</li>
         * </ul>
         * @param {Data} data 要删除的数据元素
         */
        remove(data: Data, option?: { keepStructure?: boolean, keepChildren?: boolean }): void;

        /**
         * 通过id删除数据元素
         * @param {number} id 要删除的数据元素id
         */
        removeDataById(id: string | number): void;

        /**
         * 通过tag删除数据元素
         * @param {string} tag 要删除的数据元素tag
         */
        removeDataByTag(tag: string): void;

        /**
         * 删除数据模型增删变化事件监听器
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         */
        removeDataModelChangeListener(listener: Function, scope?: any): void;

        /**
         * 删除调度任务
         * @param task 调度任务对象，注意必须是 add 时的同一引用对象
         */
        removeScheduleTask(task: ScheduleTask): void;

        /**
         * 删除数据模型增删变化事件监听器，{@link DataModel#removeDataModelChangeListener removeDataModelChangeListener}的缩写
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         */
        umm(listener: Function, scope?: any): void;

        /**
         * 删除模型中Data元素属性变化事件监听器
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         */
        removeDataPropertyChangeListener(listener: Function, scope?: any): void;

        /**
         * 删除模型中Data元素属性变化事件监听器，{@link DataModel#removeDataPropertyChangeListener removeDataPropertyChangeListener}的缩写
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         */
        umd(listener: Function, scope?: any): void;

        /**
         * 删除监听Data在DataModel中的层次(用于TreeView、TreeTableView等)变化事件的监听器
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         */
        removeHierarchyChangeListener(listener: Function, scope?: any): void;

        /**
         * 删除监听Data在DataModel中的层次(用于TreeView、TreeTableView等)变化事件的监听器，{@link DataModel#removeHierarchyChangeListener removeHierarchyChangeListener}的缩写
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         */
        umh(listener: Function, scope?: any): void;

        /**
         * 删除监听Data在DataModel中的索引(用于拓扑组件)变化事件的监听器
         * @param {Function} listener 监听器函数
         * @param {Object} [scope] 监听器函数域
         */
        removeIndexChangeListener(listener: Function, scope?: any): void;

        /**
         * 将data在拓扑上置底
         * @param {Data} data 要置底的数据元素
         */
        sendToBottom(data: Data): void;

        /**
         * 将data在拓扑上置顶
         * @param {Data} data 要置顶的数据元素
         */
        sendToTop(data: Data): void;

        /**
         * 将数据模型序列化成JSON格式字符串
         * @param {number} space 缩进空格数
         * @returns {string} 序列化字符串
         */
        serialize(space?: number): string;

        /**
         * 设置是否自动调整data在容器中索引顺序
         * @param {boolean} autoAdjustIndex 是否自动调整data在容器中索引顺序
         */
        setAutoAdjustIndex(autoAdjustIndex: boolean): void;

        /**
         * 设置背景颜色
         * @param color 颜色
         */
        setBackground(color: string): void;

        /**
         * 设置是否正在反序列化过程中
         * @param deserializeing 
         */
        setDeserializing(deserializeing: boolean): void;

        /**
         * 设置环境逛贴图
         * @param evnmap 贴图位置
         */
        setEnvmap(evnmap: string | any[]): void;

        /**
         * 设置是否树层次结构渲染
         * GraphView 绘制层次逻辑是这样子的，HT 默认的 GraphView 是根据 DataModel.getDatas() 的顺序绘制图元，而 getDatas() 的图元索引顺序会一直自动调节变化，例如 Node 一般要呈现在其关联的 Edge 之上，孩子一般呈现在 Parent 之上，节点呈现在 Host 的吸附对象之上，包括 Group 的展开合并也会影响关联的 Edge 的显示顺序，所以对于网络拓扑图的应用一般由 HT 自行调节图元层次关系，不需要人工设置干预，操作点击时自定会有 sendToTop 的层次变化效果。

         但对于绘制工控 HMI 之类的界面图形，往往和传统的绘图软件类似，先绘制的图元呈现在下面，后绘制的在上面，可通过右键菜单之类的调节上移或下移图元，所以 HT 增加了关闭自动 sendToTop 的开关，dataModel.setHierarchicalRendering(true)，这个参数默认为 false，设置为 true 时 GraphView 就会根据 dataModel.getRoots() 以及所有 Data.getChildren() 的父子关系来绘制
         * @param enable 
         */
        setHierarchicalRendering(enable: boolean): void;

        /**
         * 定义拓扑中的层，参数为数组，数组中每个元素代表一个层，层在数组中的索引越大，在拓扑中就越靠上显示<br>
         * 注意，图元的默认layer是0，因此如果定义的层中不包含0，所有的图元默认将不可见
         * @param {Array} layers 层数组
         * @example
         * graphView.setLayers([0, 1, 'Layer2']);
         * node.setLayer(1);
         * node2.setLayer('Layer2');
         */
        setLayers(layers: Array<Object>): void;

        /**
         * 设置名称
         * @param name 名称
         */
        setName(name: string): void;

        /**
         * 设置后处理相关数据，后处理是 Bloom / Dof / 色彩饱和度
         */
        setPostProcessingData(processingData: any): void;

        /**
         * 返回当前容器中Data对象的总数
         * @returns {number}
         */
        size(): number;

        /**
         * 获取该容器的选择模型
         * @returns {SelectionModel}
         */
        sm(): ht.SelectionModel;

        /**
         * 设置该容器的选择模型
         */
        sm(sm: ht.SelectionModel): void;

        /**
         * 以matchFunc为过滤函数构建新的元素集合并返回
         * @param {Function} [matchFunc] 过滤函数
         * @param {Object} [scope] 函数域
         * @returns {List} 元素集合
         */
        toDatas(matchFunc?: Function, scope?: any): List;

        /**
         * 将数据模型序列化成JSON格式对象
         * @returns {Object} JSON对象
         */
        toJSON(): any;

        /**
        * 重做操作，必须设置 historyManager 才会生效
        */
        redo(): void;

        /**
         * 恢复操作，必须设置 historyManager 才会生效
         */
        undo(): void;
    }

    /**
     * 序列化器
     */
    export class JSONSerializer {
        /**
         * 
         * @param dm 数据模型
         */
        constructor(dm?: DataModel);

        /**
         * 反序列化
         * @param json 要反序列化的对象或者 json 字符串，也可以是个 json 文件地址
         * @param rootParent 默认根节点的父节点，设置后所有孩子节点父亲节点都会是它
         * @param options 是否设置节点 id
         */
        deserialize(json: string | Object, rootParent?: Data, options?: boolean): void;

        deserializeData(data: ht.Data, json: any): void;

        /**
         * 函数返回 Object 类型的 map 对象，key 为要序列化的 get/set 属性，可重载自定义
         * @param data 
         * @returns {Object}
         */
        getProperties(data: Data): Object;

        /**
         * 函数返回 Object 类型的 map 对象，key 为要序列化的 style 属性，可重载自定义
         * @param data 
         * @returns {Object}
         */
        getStyles(data: Data): Object;

        /**
         * 函数返回 Object 类型的 map 对象，key 为要序列化的 attr 属性，可重载自定义
         * @param data 
         * @returns {Object}
         */
        getAttrs(data: Data): Object;

        /**
         * 获取类声明(构造函数)
         * @returns {Function} 
         */
        getClass(): Function;

        /**
         * 获取类全名
         * @returns {string}
         */
        getClassName(): string;

        /**
         * 函数默认返回true代表序列化所有对象，重载该函数可自定义data是否参与序列化
         * @param data 
         * @returns {boolean}
         */
        isSerializable(data: Data): boolean;

        /**
         * 序列化数据模型内容，返回序列化后的字符串
         * @returns {string}
         */
        serialize(): string;

        /**
         * 返回序列化后的对象
         * @returns {any}
         */
        toJSON(): any;
    }


    /**
     * 射线检测器
     */
    export class Raycaster {
        constructor(g3d: graph3d.Graph3dView);

        /**
         * 三角检测计算时的浮点精度误差，默认 1e-9
         * @since 7.7.0
         * @returns {number}
         */
        getTriangleTestEpsilon(): number;

        /**
         * 设置三角检测的精度误差
         * @since 7.7.0
         * @param {number} newEpsilon 
         */
        setTriangleTestEpsilon(newEpsilon: number): void;

        /**
         * 当前 raycaster 判定碰撞时是否背面裁切
         * @since 7.7.0
         * @returns {boolean}
         */
        getBackfaceCulling(): boolean;

        /**
         * 设置当前 raycaster 是否背面裁切
         * @since 7.7.0
         * @param {boolean} v
         */
        setBackfaceCulling(v: boolean): void;
    }

    /**
     * 2D拓扑包
     */
    namespace graph {

        /**
         * 拓扑图形组件graph.GraphView是HT框架中2D功能最丰富的组件，其相关类库都在graph包下。<br>
         * GraphView具有基本图形的呈现和编辑、拓扑节点连线及自动布局功能；
         * 封装了电力和电信等行业预定义对象，具有动画渲染等特效， 因此其应用面很广泛，可作为监控领域的绘图工具和人机界面，或作为一般性的图形化编辑工具，或扩展成工作流和组织图等企业应用。
         * @param {DataModel} dataModel 绑定的数据模型
         * @constructor
         */

        export class GraphView {

            /** 
             * 正在平移
             */
            _panning?: boolean;


            constructor(dataModel?: DataModel);

            /**
             * 对渲染在节点上的dom|ht.widget组件|ht.ui组件进行布局
             * @param {ht.Node } data 节点 
             * @param {DOM|Object} gv dom|ht.widget组件|ht.ui组件
             * @param {boolean} bound 是否不使用使用css transform进行缩放
             */
            layoutHTML(data: ht.Node, gv: any, bound: boolean): any;

            /**
             * 执行布局
             * @param x x轴坐标
             * @param y y轴坐标
             * @param width 区域宽度 
             * @param height 区域高度
             */
            layout(x: number, y: number, width: number, height: number): void;

            /**
             * 增加底层Painter<br>
             * 拓扑组件上提供Painter接口，开发者可以使用Canvas的画笔对象自由绘制任意形状，底层Painter绘制在拓扑最下面
             * @param  painter 可传递绘制函数或者对象。为对象时在 draw 属性上实现绘制函数
             * @example 
             * //Painter示例1：
             * function MyBottomPainter() {
             * }
             * ht.Default.def(MyBottomPainter, Object, {
             *     draw: function (g) {
             *         g.save();
             *         //draw...
             *         g.restore();
             *     }
             * });
             * graphView.addBottomPainter(new MyBottomPainter());
             * //Painter示例2:
             * var painter = function (g) {
             *     g.save();
             *     //draw...
             *     g.restore();
             * }
             * graphView.addBottomPainter(painter);
             */
            addBottomPainter(painter: painter | basePainterClass): void;

            /**
             * 增加交互事件监听器
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
             * @example 
             * //示例：
             * graphView.addInteractorListener(function(event) {
             * 		//event格式：
             * 		{
             * 			//clickData, doubleClickData, clickBackground, doubleClickBackground,
             * 			//beginRectSelect, betweenRectSelect, endRectSelect, beginMove, betweenMove, endMove,
             * 			//beginPan, betweenPan, endPan, beginEditRect, betweenEditRect, endEditRect, beginEditPoint, betweenEditPoint, endEditPoint
             * 			//beginEditRotation, betweenEditRotation, endEditRotation, moveLeft, moveRight, moveUp, moveDown, toggleNote, toggleNote2
             * 			kind: 'clickData',//事件类型
             * 			data: data,//事件相关的数据元素
             * 			part: "part",//事件的区域,icon、label等
             * 			event: e//html原生事件
             * 		}
             * });
             */
            addInteractorListener(listener: Function, scope?: any, ahead?: boolean): void;

            /**
             * 增加自身属性变化事件监听器
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
             */
            addPropertyChangeListener(listener: Function, scope?: any, ahead?: boolean): void;

            /**
             * 增加顶层Painter<br>
             * 拓扑组件上提供Painter接口，开发者可以使用Canvas的画笔对象自由绘制任意形状，顶层Painter绘制在拓扑最上面
             * @param  painter 可传递绘制函数或者对象。为对象时在 draw 属性上实现绘制函数
             * @example 
             * //Painter示例1：
             * function MyTopPainter() {
             * }
             * ht.Default.def(MyTopPainter, Object, {
             *     draw: function (g) {
             *         g.save();
             *         //draw...
             *         g.restore();
             *     }
             * });
             * graphView.addTopPainter(new MyTopPainter());
             * //Painter示例2:
             * var painter = function (g) {
             *     g.save();
             *     //draw...
             *     g.restore();
             * }
             * graphView.addTopPainter(painter);
             */
            addTopPainter(painter: painter | basePainterClass): void;

            /**
             * 监听视图事件，如布局、刷新等
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
             */
            addViewListener(listener: Function, scope?: any, ahead?: boolean): void;

            /**
             * 判断阶段层级，可重载自定义
             * @param {Data} data 节点
             * @returns {number}
             */
            adjustIndex(data: Data): number;

            /**
             * 传入即将设置的水平平移值，返回最终设置值，可重载限制水平平移范围
             * @param {number} value 原始水平平移值
             * @returns {number} 新的水平平移值
             */
            adjustTranslateX(value: number): number;

            /**
             * 传入即将设置的垂直平移值，返回最终设置值，可重载限制垂直平移范围
             * @param {number} value 原始垂直平移值
             * @returns {number} 新的垂直平移值
             */
            adjustTranslateY(value: number): number;

            /**
             * 传入即将修改的缩放值，返回最终运行设置的缩放值，可重载进行自定义
             * @param {number} value 原始缩放值
             * @returns {number} 最终缩放值
             */
            adjustZoom(value: number): number;

            /**
             * 将组件加入到指定的 DOM 元素底下，不指定则加入到 document.body 下
             * @param parentNode 父 DOM,默认为 document.body
             */
            addToDOM(parentNode?: HTMLDivElement): void;

            /**
             * 追加 dom 元素到视图的根 dom 下，并返回是否追加成功
             * @param html 可以是个 dom 节点或者 ht 的视图组件
             * @param ignoreParentExist 是否不忽略已存在检查，若不传或为 false 则是进行检查，为 true 忽略
             * @returns {boolean}
             */
            appendHTML(html: any, ignoreParentExist?: boolean): boolean;


            /**
             * 自动根据交互事件位置滚动画布
             * @param e 
             * @param lastClientPoint 
             */
            autoScroll(e: MouseEvent, lastClientPoint: Point): void;


            /**
             * 判断距离节点最近的吸附点信息
             * @param data 节点
             * @param point 要判断的坐标点
             * @example 返回信息如
             * {
                    index: 吸附点下标,
                    distance: 靠近距离
                    info: 定义的吸附点信息,
                    point: 位置信息
                }
             * @returns {any}
             */
            calculateAttachPoint(data: Data, point: Point): any;

            /**
             * 判断所在位置离连线最近的位置，可能是一个拐点，也可能是一个百分比值, 别名: {@link graph.GraphView#getNeareastPositionOfPath getNeareastPositionOfPath} 
             * @param edge 连线
             * @param point 位置点
             * @param skipIndex 跳过的拐点
             * @example
             * // 当是拐点时
             * {
                    index: 拐点下标,
                    distance: 靠近距离
                    point: 位置信息
                }
             * // 当线段百分比位置时
             * {
                    percent: 线段百分比位置,
                    distance: 靠近距离
                    point: 位置信息
                }
             * @returns {any}
             */
            calculateEdgePosition(edge: Edge, point: Point, skipIndex?: number): any;


            /**
             * 判断所在位置离连线最近的位置，可能是一个拐点，也可能是一个百分比值, 是 {@link graph.GraphView#calculateEdgePosition calculateEdgePosition} 的别名
             * @param edge 连线
             * @param point 位置点
             * @param skipIndex 跳过的拐点
             * @example
             * // 当是拐点时
             * {
                    index: 拐点下标,
                    distance: 靠近距离
                    point: 位置信息
                }
             * // 当线段百分比位置时
             * {
                    percent: 线段百分比位置,
                    distance: 靠近距离
                    point: 位置信息
                }
             * @returns {any}
             */
            getNeareastPositionOfPath(edge: Edge, point: Point, skipIndex?: number): any;

            /**
             * 判断交互事件是否在对应节点上双击
             * @param e 
             * @param data 
             * @returns {boolean}
             */
            checkDoubleClickOnNote(e: MouseEvent, data: Data): boolean;

            /**
             * 计数帧
             */
            countFrame(): number;

            /**
             * 绘制数据
             * @param g 
             * @param data 
             * @param rect 
             */
            drawData(g: CanvasRenderingContext2D, data: Data, rect: Rect): void;

            /**
             * 关闭脏矩形(一旦 disable，可能会有性能问题)
             * @default false
             */
            disableDirtyRect(): void;

            /**
             * 关闭ToolTip功能
             */
            disableToolTip(): void;

            /**
              * 获取{@link SelectionModel#getDataModel getDataModel}的缩写
              */
            dm(): DataModel;

            /**
             * 设置数据模型 {@link SelectionModel#getDataModel getDataModel}的缩写
             * @returns {DataModel} dataModel
             */
            dm(dataModel: DataModel): void;

            /**
              * 反序列化
              * @param url 反序列化内容，可为 JSON 对象，JSON 格式字符串，JSON 路径
              * @param params params可为对象,包含如下属性，或者为回调函数;
              * setId: boolean, 保持 Node id 不变
              * finishFunc: function, 反序列化完成后的回调函数
              * justDatas: boolean, 只序列化节点
              * disableOnPreDeserialize: boolean, 取消执行 onPreDeserialize 方法
              * disableInit: boolean, 取消执行 init 方法
              * disableOnPostDeserialize: boolean, 取消执行 onPostDeserialize 方法
              * reset: boolean, 重置场景状态
              * @example 
              * view.deserialize('previews/index.json', function(json, dm, view, datas){
              * 
              * });
              */
            deserialize(url: string | Object, params?: deserializeParams | deserializeFinishFunc): void;

            /**
             * 提供一个回调函数遍历此拓扑中的图元，与DataModel上的each方法不同，此方法还考虑了拓扑中的Layer，从低Layer向高Layer遍历
             * @param {Function} func 遍历函数
             * @param {Object} [scope] 函数域
             * @example 
             * graphView.each(function(data) {
             *     console.log(data: Data);
             * });
             */
            each(func: (data: Data, index?: number) => void, scope?: Object): void;

            /**
             * 启用ToolTip
             */
            enableToolTip(): void;

            /**
             * 启用脏矩形
             */
            enableDirtyRect(): void;

            fi(event: any): void;

            fireInteractorEvent(event: any): void;

            /**
             * 派发属性变化事件，可使用fp的简写方式
             * @param property 属性
             * @param oldValue 旧值
             * @param newValue 新值
             */
            firePropertyChange(property: string, oldValue: any, newValue: any): void;

            /**
             * 派发属性变化事件，firePropertyChange 方法的简写
             * @param property 属性
             * @param oldValue 旧值
             * @param newValue 新值
             */
            fp(property: string, oldValue: any, newValue: any): void;

            /**
             * 派发 View 事件
             * @param event 
             */
            fireViewEvent(event: any): void;

            /**
             * 缩放平移整个拓扑以展示选中的所有图元
             * @param padding 缩放后图元区域与拓扑边缘的距离，默认为20
             * @param anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             * @param notZoomIn 
             * @returns {AnimInstance}
             */
            fitSelection(padding?: number, anim?: boolean | AnimOption, notZoomIn?: boolean): AnimInstance;

            /**
             * 缩放平移整个拓扑以展示所有的图元
             * @param anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             * @param padding 缩放后图元区域与拓扑边缘的距离，默认为20
             * @param notZoomIn 是否将最小缩放值限定为1
             */
            fitContent(anim?: boolean | AnimOption, padding?: number, notZoomIn?: boolean): void;

            /**
             * 缩放平移整个拓扑以展示参数Data
             * @param data 要显示的data
             * @param anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             * @param padding 缩放后图元区域与拓扑边缘的距离，默认为20
             * @param notZoomIn 是否将最小缩放值限定为1
             * @param retry 当拓扑状态异常时，是否延时重试fitData，默认为true
             */
            fitData(data: Data, anim?: boolean | AnimOption, padding?: number, notZoomIn?: boolean, retry?: boolean): void;

            /**
             * 缩放平移整个拓扑以展示矩形范围内的图元
             * @param rect 矩形范围
             * @param anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             * @param notZoomIn 是否将最小缩放值限定为1
             */
            fitRect(rect: Rect, anim?: boolean | AnimOption, notZoomIn?: boolean): void;

            /**
             * 返回节点绘制信息
             * @param data 节点
             * @returns {any}
             */
            getDataUI(data: Data): any;

            /**
             * 获取锚点可编辑过滤器
             * @returns {Function}
             */
            getAnchorEditableFunc(): Function;

            /**
             * 获取自动滚动区域，当鼠标距离拓扑边缘小于这个值时，拓扑自动滚动(调整translateX或translateY)
             * @returns {number} 自动滚动区域
             */
            getAutoScrollZone(): number;

            /**
             *  返回节点的吸附点信息，默认优先得到 style 中的 attach.points，若无则返回矢量定义上的 attachPoints 信息，可重载自定义
             * @param data 
             * @example
             *  // 获取目标 data 的吸附点配置，格式形如：
                // [
                //    { x : 0, y : 1, customInfo : 'hello' },
                //    { x : 1, y : 1, offsetX : 10, offsetY : 20, customInfo : 'world' },
                // ]
             */
            getAttachPoints(data: Data): any;

            /**
             * 获取目标 data 的吸附方式，可选值：close-足够接近，默认；strict-最
             * @param data 
             * @returns {string}
             */
            getAttachStyle(data: Data): string;

            /**
             * 获取图元body的染色，可重载此方法返回自定义的颜色
             * @param {Data} data 要染色的图元
             * @returns {color} 最终颜色，默认为data.s('body.color')
             */
            getBodyColor(data: Data): string;

            /**
             * 获取图元边框颜色，可重载此方法返回自定义的颜色
             * @param {Data} data 要染色的图元
             * @returns {color} 最终颜色，默认为data.s('border.color')
             */
            getBorderColor(data: Data): string;

            /**
             * 获取所有底层绘制器
             * @returns {Array|null}
             */
            getBottomPainters(): any[];

            /**
             * 获取Group内child的尺寸范围，这个尺寸参与计算Group的大小
             * @param {Data} child 子节点
             * @returns {Object} 子节点的尺寸范围
             */
            getBoundsForGroup(child: Data): Object;

            /**
             * 获取拓扑的画布
             * @returns {HTMLCanvasElement} 画布
             */
            getCanvas(): HTMLCanvasElement;

            /**
             * 获取拓扑中所有图元占用的矩形区域
             * @returns {Object} 内容区域
             */
            getContentRect(): Object;

            /**
             * 获取当前子网
             * @returns {SubGraph} 子网对象
             */
            getCurrentSubGraph(): SubGraph;

            /**
             * 获取类声明(构造函数)
             * @returns {Function} 类声明(构造函数)
             */
            getClass(): Function;

            /**
             * 获取类全名，继承Data并希望序列化时应该重写此方法返回子类的类名字符串
             * @returns {string} 类全名
             */
            getClassName(): string;

            /**
             * 获取父类声明(构造函数)，继承类时可以用来调用父类构造或函数
             * @returns {Function} 父类声明(构造函数)
             */
            getSuperClass(): Function;

            /**
             * 获取裁切界限
             * @returns {any}
             */
            getClipBounds(): any;

            /**
             * 获取核心交互器
             * @returns {any} 交互器
             */
            getCoreInteractor(): any;

            /**
             * 获取当前的连接动作类型，配合 Default 上的 getConnectAction 和 setConnectAction 使用
             * @returns {string}
             */
            getCurrentConnectActionType(): string;

            /**
             * 传入逻辑坐标点或者交互event事件参数，返回当前点下的图元，filter可进行过滤
             * @param {Object|Event} pointOrEvent 逻辑坐标点或交互事件对象(如鼠标事件对象)
             * @param {Functoin} [filter] 过滤器函数，传入data,自定义逻辑返回true或false判断此data是否可被getDataAt返回
             * @param {number} [range] 扩大点范围
             * @returns {Data|null} 点下的图元
             */
            getDataAt(pointOrEvent: Object, filter?: Function, range?: number): Data | null;

            /**
             * 获取绑定的数据模型
             * @returns {DataModel} 数据模型
             */
            getDataModel(): DataModel;

            /**
             * 传入逻辑坐标点或者交互event事件参数，返回当前点下的图元及part信息
             * @param {Object|Event} pointOrEvent 逻辑坐标点或交互事件对象(如鼠标事件对象)
             * @returns {Object} 图元和part信息
             */
            /**
             * 传入逻辑坐标点或者交互event事件参数，返回当前点下的图元及part信息
             * @param pointOrEvent 逻辑坐标点或交互事件对象(如鼠标事件对象)
             * @param filter 过滤器，可以忽略一些不想选到的节点，data => boolean
             * @param range 
             * @returns {Object} 图元和part信息
             */
            getDataInfoAt(pointOrEvent: MouseEvent | Point, filter?: Function, range?: any): Object;

            /**
             * 获取逻辑坐标区域内的图元
             * @param {rect} rect 逻辑坐标区域
             * @param {boolean} [intersects] 指定相交选中还是包含选中，true表示相交，false表示包含。
             * @param {boolean} [selectable] 是否只返回可被选中的图元，可否被选中通过isSelectable判断
             * @returns {List}
             */
            getDatasInRect(rect: Rect, intersects?: boolean, selectable?: boolean): List;

            /**
             * 获取图元的UI类
             * @param {Data} data 图元
             * @returns {Object}
             */
            getDataUI(data: Data): Object;

            /**
             * 获取图元UI的绘制范围
             * @param {Data} data 图元
             * @returns {Object}
             */
            getDataUIBounds(data: Data): Object;

            /**
             * 获取调试提示信息
             * @returns any
             */
            getDebugTip(): any;

            /**
             * 返回禁用遮罩层 div 
             * @returns {HTMLElement}
             */
            getDisabledDiv(): HTMLElement;

            /**
             * 获取连线的绘制信息
             * @returns {any}
             */
            getEdgeInfo(edge: Edge): any;

            /**
             * 获取连线起始节点连接点位置
             * @returns {Point} 点
             */
            getEdgeSourcePosition(): Point;

            /**
             * 获取连线结束节点连接点位置
             * @returns {Point} 点
             */
            getEdgeTargetPosition(): Point;

            /**
             * 获取交互样式值，必须 gv.setEditable(true) 时才有效
             * @param name 
             * @returns {any}
             */
            getEditStyle(name: string): any;

            /**
             * 获取编辑过滤器函数
             * @returns {Function}
             */
            getEditableFunc(): Function;

            /**
             * 获取编辑交互器
             * @returns {graph.EditInteractor|graph.XEditInteractor}
             */
            getEditInteractor(): ht.graph.EditInteractor;

            /**
             * 获取编辑交互器中编辑点的背景色
             * @returns {color}
             */
            getEditPointBackground(): string;

            /**
             * 获取编辑交互器中编辑点的边框颜色
             * @returns {color}
             */
            getEditPointBorderColor(): string;

            /**
             * 获取编辑交互器中编辑点的尺寸
             * @returns {number}
             */
            getEditPointSize(): number;

            /**
             * 获取全屏的数据
             * @returns {Array<any>}
             */
            getFullscreenDatas(): Array<any>;

            /**
             * 获取横向滚动条的 div 对象
             * @returns {HTMLDivElement}
             */
            getHScrollBar(): HTMLDivElement;
            /**
             * 
             * 获取横向滚动条的 div 对象
             * @returns {HTMLDivElement}
             */
            getVScrollBar(): HTMLDivElement;

            /**
             * 获取拓扑组件的布局高度
             * @returns {number}
             */
            getHeight(): number;

            /**
             * 获取悬停延迟时间，若无设置使用 ht.Default.hoverDelay
             * @returns {number}
             */
            getHoverDelay(): number;

            /**
             * 传入逻辑坐标点或者交互event事件参数、图元对象，判断当前点下的icon信息
             * @param {Object|Event} pointOrEvent 逻辑坐标点或交互事件对象(如鼠标事件对象)
             * @example //返回值示例：
             * {
             * 	   data: data,//相关数据元素
             * 	   key: 'key',//styleIcon名
             * 	   index: 0,//styleIcon中第几个icon
             * 	   name: 'name'//styleIcon中相应icon的名字
             * }
             *
             * @returns {Object}
             */
            getIconInfoAt(pointOrEvent: Object, data: Data): Object;

            /**
             * 获取交互器
             * @returns {List}
             */
            getInteractors(): List;

            /**
             * 获取节点图片，可重载自定义
             * @param data 
             * @returns {any}
             */
            getImage(data: Data): any;

            /**
             * 获取图元的label，用于在拓扑上显示文字信息，可重载返回自定义文字
             * @param {Data} data 图元
             * @returns {string} 图元label文字，默认返回data.s('label')||data.getName();
             */
            getLabel(data: Data): string;

            /**
             * 获取图元的第二个label，用于在拓扑上显示文字，可重载返回自定义文字
             * @param {Data} data 图元
             * @returns {string} 图元第二个label的文字，默认返回data.s('label2')
             */
            getLabel2(data: Data): string;

            /**
             * 获取图元的第二个label的背景色，可重载返回自定义颜色
             * @param {Data} data 图元
             * @returns {color} 图元第二个label的背景色，默认返回data.s('label2.background')
             */
            getLabel2Background(data: Data): string;

            /**
             * 获取图元的第二个label的文字颜色，可重载返回自定义颜色
             * @param {Data} data 图元
             * @returns {color} 图元第二个label的文字颜色，默认返回data.s('label2.color')
             */
            getLabel2Color(data: Data): string;

            /**
             * 获取图元label的背景色，可重载返回自定义颜色
             * @param {Data} data 图元
             * @returns {color} 图元label的背景色，默认返回data.s('label.background')
             */
            getLabelBackground(data: Data): string;

            /**
             * 获取图元label的文字颜色，可重载返回自定义颜色
             * @param {Data} data 图元
             * @returns {color} 图元label的文字颜色，默认返回data.s('label.color')
             */
            getLabelColor(data: Data): string;

            /**
             * 获取拓扑中已定义的层
             * @returns {Array}
             */
            getLayers(): Array<Object>;

            /**
             * 获得所有的层
             * @returns {Array}
             */
            getLayersInfo(): Array<Object>;

            /**
             * 获取指定节点的移动模式，值可为：x、y、xy ，表示可横向、纵向、任意方向移动
             * @param e 
             * @param moveData 
             * @returns {string}
             */
            getMoveMode(e: any, moveData: Data): string;

            /**
             * 获得节点举行区域
             * @param node 
             * @returns {Rect} 区域
             */
            getNodeRect(node: Node): Rect;

            /**
             * 获取屏幕 dom 坐标
             * @param point 可以是一个 \{ x, y \} 对象，或者 x 坐标
             * @param y y 坐标
             * @returns {Point} 点
             */
            getScreenPoint(point: Point | number, y?: number): Point;

            /**
             * 获取选中颜色，默认返回 style 中的 select.color 属性，可重载自定义
             * @param data 
             * @returns {string}
             */
            getSelectColor(data: Data): string;

            /**
             * 获取哪些属性可以被序列化
             * @returns {any}
             */
            getSerializableProperties(): any;

            /**
             * 获得节点绘制的多边形类型，默认返回 style 中的 shape 属性，重载自定义
             * @param {Node} node 
             * @returns {string}
             */
            getShape(node: Node): string;

            /**
             * 获得节点状态值，默认返回 style 中的 state 属性，若空返回矢量定义中的 state 属性，详见矢量 state 机制，可重载自定义
             * @param node 
             * @returns {string}
             */
            getState(node: Node): string;

            /**
             * 获得双击文本编辑信息，可重载自定义
             * @param data 
             * @example
             * // 默认只有文本可编辑
             * if (data instanceof Text) {
                    returns {
                        name: 'text', // 编辑的属性名字
                        accessType: 's', // 编辑的属性类型，p | a | s
                        isMultiline: false // 是否为多行编辑
                    };
                }
             * @returns {Object}
             */
            getTextEditInfo(data: Data): Object;

            /**
             * 获取所有顶层绘制器
             * @returns {Array}
             */
            getTopPainters(): any[];

            /**
             * 传入HTML事件对象，将事件坐标转换为拓扑中的逻辑坐标
             * @param {Event} event 事件对象
             * @returns {Point}
             */
            getLogicalPoint(event: MouseEvent): Point;

            /**
             * 获取移动过滤器函数
             * @returns {Function}
             */
            getMovableFunc(): Function;

            /**
             * 获取图元的note，用于在拓扑上显示标注信息，可重载返回自定义文字
             * @param {Data} data 图元
             * @returns {string} 图元note文字，默认返回data.s('note')
             */
            getNote(data: Data): string;

            /**
             * 获取图元的第二个note，用于在拓扑上显示标注信息，可重载返回自定义文字
             * @param {Data} data 图元
             * @returns {string} 图元第二个note文字，默认返回data.s('note2')
             */
            getNote2(data: Data): string;

            /**
             * 获取图元的第二个note的背景色，可重载返回自定义颜色
             * @param {Data} data 图元
             * @returns {color} 图元第二个note的背景色，默认返回data.s('note2.background')
             */
            getNote2Background(data: Data): string;

            /**
             * 获取图元note的文字颜色，可重载返回自定义颜色
             * @param {Data} data 图元
             * @returns {color} 图元note的文字颜色，默认返回data.s('note.background')
             */
            getNoteBackground(data: Data): string;

            /**
             * 获取图元的透明度，可重载返回自定义透明度
             * @param {Data} data 图元
             * @returns {number} 图元透明度，默认返回data.s('opacity')
             */
            getOpacity(datadata: Data): number;

            /**
             * 获取点编辑(Shape、Edge等)过滤器函数
             * @returns {Function}
             */
            getPointEditableFunc(): Function;

            /**
             * 获取大小编辑过滤器函数
             * @returns {Function}
             */
            getRectEditableFunc(): Function;

            /**
             * 获取框选选择框的背景色
             * @returns {color}
             */
            getRectSelectBackground(): string;

            /**
             * 获取框选选择框的边框颜色
             * @returns {color}
             */
            getRectSelectBorderColor(): string;

            /**
             * 获取旋转编辑过滤器函数
             * @returns {Function}
             */
            getRotationEditableFunc(): Function;

            /**
             * 获取图元编辑时的旋转控制点坐标
             * @param {Data} data 图元
             * @returns {Object} 旋转控制点坐标
             */
            getRotationPoint(data: Data): Object;

            /**
             * 获取滚动条颜色
             * @returns {color}
             */
            getScrollBarColor(): string;

            /**
             * 获取滚动条宽度
             * @returns {number}
             */
            getScrollBarSize(): number;

            /**
             * 获取拓扑的滚动区域，即contentRect + viewRect
             * @returns {Object} 矩形区域
             */
            getScrollRect(): Object;

            /**
             * 获取选择过滤器函数
             * @returns {Function}
             */
            getSelectableFunc(): Function;

            /**
             * 传入逻辑坐标点或者交互event事件参数，返回当前点下已选中的图元
             * @param {Object|Event} pointOrEvent 逻辑坐标点或交互事件对象(如鼠标事件对象)
             * @returns {Data|null}
             */
            getSelectedDataAt(pointOrEvent: Object): Data | null;

            /**
             * 获取选中模型
             * @returns {SelectionModel}
             */
            getSelectionModel(): SelectionModel;

            /**
             * 获取ToolTip文字，可重载返回自定义的toolTip文字
             * @param {Event} e 鼠标或Touch事件对象
             * @returns {string|null} toolTip文字，默认取出鼠标下的图元，然后返回其getToolTip()
             */
            getToolTip(e: Event): string | null;

            /**
             * 获取水平平移值
             * @returns {number} 水平平移值
             */
            getTranslateX(): number;

            /**
             * 获取垂直平移值
             * @returns {number} 垂直平移值
             */
            getTranslateY(): number;

            /**
             * 获取拓扑组件的根层div
             * @returns {HTMLDivElement}
             */
            getView(): HTMLDivElement;

            /**
             * 获取拓扑组件中可见区域的逻辑尺寸
             * @returns {Object}
             */
            getViewRect(): Rect;

            /**
             * 获取可见过滤器函数
             * @returns {Function}
             */
            getVisibleFunc(): Function;

            /**
             * 获取拓扑组件的布局宽度
             * @returns {number}
             */
            getWidth(): number;

            /**
             * 获取拓扑整体缩放值
             * @returns {number}
             */
            getZoom(): number;

            /**
             * 获取路径的百分比位置
             * @param shape 不规则图形节点
             * @param percent 百分比 0-1
             * @returns {Point}
             */
            getPercentPositionOfPath(shape: Data, percent: number): Point;

            /**
             * 获取不规则图形上的点位置的具体信息
             * @param {Data} shape 不规则图形
             * @returns {any}
             */
            getPointsOfPath(shape: Data): any;

            /**
             * 图元点击回调，可重载自定义
             * @param e 
             * @param data 
             * @param part 
             */
            handleClick(e: MouseEvent, data: Data, part: string): void;

            /**
             * 处理数据节点变化，可重载自定义
             * @param event 
             */
            handleDataModelChange(event: any): void;

            /**
             * 处理数据节点属性变化，可重载自定义
             * @param event 
             */
            handleDataModelPropertyChange(event: any): void;

            /**
             * 处理数据属性变化，可重载自定义
             * @param event 
             */
            handleDataPropertyChange(event: any): void;

            /**
             * 处理按下 delete 按键的动作，可重载自定义
             * @param event 
             */
            handleDelete(event: any): void;

            /**
             * 图元双击回调，可重载自定义
             * @param e 
             * @param data 
             * @param part 
             */
            handleDoubleClick(e: MouseEvent, data: Data, part: string): void;

            /**
             * 处理层次结构更改，可重载自定义
             * @param event 
             */
            handleHierarchyChange(event: any): void;

            /**
             * 案件键盘事件，可重载自定义
             * @param event 
             */
            handleKeyDown(event: KeyboardEvent): void;

            /**
             * 处理 touch 设备上的双指操作交互，可重载自定义
             * @param event 
             */
            handlePinch(event: TouchEvent): void;

            /**
             * 处理鼠标滚轮操作交互，可重载自定义
             * @param event 
             * @param delta 滚动步进
             */
            handleScroll(event: MouseEvent, delta?: number): void;

            /**
             * 处理选中变化事件
             * @param event 
             */
            handleSelectionChange(event: any): void;

            /**
             * 隐藏调试面板
             */
            hideDebugTip(): void;

            /**
             * 无效拓扑，并调用延时刷新
             * @param {number} delay 延迟刷新的间隔事件(单位:ms)
             */
            invalidate(delay?: number): void;

            /**
             * 无效拓扑中的所有图元
             */
            invalidateAll(): void;

            /**
             * 无效拓扑中的图元
             * @param {Data} data 要无效的图元
             */
            invalidateData(data: Data): void;

            /**
             * 无效选中模型中的图元
             */
            invalidateSelection(): void;

            /**
             * 是否自动隐藏滚动条
             * @returns {boolean}
             */
            isAutoHideScrollBar(): boolean;

            /**
             * 选中图元时，是否自动平移拓扑以确保该图元出现在可见区域内
             * @returns {boolean}
             */
            isAutoMakeVisible(): boolean;

            /**
             * 节点锚点是否可编辑，如果要设置节点锚点都不可编辑可重写这个方法
             * @returns {boolean}
             */
            isAnchorEditable(): boolean;

            /**
             * 连接动作按钮是否可见
             * @param data 
             * @param Data 
             * @returns {boolean}
             */
            isConnectActionVisible(data: Data): boolean;

            /**
             * 返回调试面板是否可见
             * @returns {boolean}
             */
            isDebugTipShowing(): boolean;

            /**
             * 判断节点是否可交互，默认由 style 中的 interactive 决定，可重载自定义，如禁用所有交互 gv.isInteractive = () => false;
             * @returns {boolean}
             */
            isInteractive(data: Data): boolean;

            /**
             * 判断节点是否像素精确，默认由 style 中的 isPixelPerfect 决定，可重载自定义
             */
            isPixelPerfect(data: Data): boolean;

            /**
             * 判断 edge 是否可以连接到 data 上，可重载自定义
             * @param edge 
             * @param data 
             * @param type 
             * @returns {boolean}
             */
            isSourceTargetEditable(edge: Edge, data: Node | Edge, type?: string): boolean;

            /**
             * 返回提示功能是否可用
             * @returns {boolean}
             */
            isToolTipEnabled(): boolean;

            /**
             * 判断一个节点是否可以成为对齐指导线的参考节点，默认都返回 true ，可重载自定义
             * @param node 
             * @returns {boolean}
             */
            isValidGuideLineSource(node: Node): boolean;

            /**
             * 判断视图是否可缩放
             * @returns {boolean}
             */
            isZoomable(): boolean;

            /**
             * 组件是否处于不可用状态，处于此状态时不能进行任何操作并且会遮挡一层蒙板
             * @returns {boolean}
             */
            isDisabled(): boolean;

            /**
             * 判断图元是否可被编辑
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isEditable(data: Data): boolean;

            /**
             * 图元编辑点是否可见，默认当拓扑缩放值大于0.15时可见
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isEditVisible(data: Data): boolean;

            /**
             * 判断图元label是否可见，默认当拓扑缩放值大于0.15时可见
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isLabelVisible(data: Data): boolean;

            /**
             * 判断图元是否可移动
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isMovable(data: Data): boolean;

            /**
             * 判断图元note是否可见，默认当拓扑缩放值大于0.15时可见
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isNoteVisible(data: Data): boolean;

            /**
             * 拓扑是否可以通过鼠标拖拽进行平移操作
             * @returns {boolean}
             */
            isPannable(): boolean;

            /**
             * 判断图元(Shape、Edge等)的点是否可编辑
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isPointEditable(data: Data): boolean;

            /**
             * 判断图元大小是否可编辑
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isRectEditable(data: Data): boolean;

            /**
             * 判断拓扑上是否允许框选操作
             * @returns {boolean}
             */
            isRectSelectable(): boolean;

            /**
             * 判断拓扑上是否允许通过空格将拓扑的缩放和平移值复位
             * @returns {boolean}
             */
            isResettable(): boolean;

            /**
             * 判断图元是否可编辑旋转
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isRotationEditable(data: Data): boolean;

            /**
             * 判断拓扑滚动条是否可见
             * @returns {boolean}
             */
            isScrollBarVisible(): boolean;

            /**
             * 判断图元是否可被选中
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isSelectable(data: Data): boolean;

            /**
             * 判断图元是否被选中
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isSelected(data: Data): boolean;

            /**
             * 根据id判断图元是否被选中
             * @param {string|number} id 图元id
             * @returns {boolean}
             */
            isSelectedById(id: string | number): boolean;

            /**
             * 当前拓扑是否共享选中模型
             * @returns {boolean}
             */
            isSelectionModelShared(): boolean;

            /**
             * 拓扑中的图元的选中边框是否可见，默认当拓扑缩放值大于0.15时可见
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isSelectVisible(data: Data): boolean;

            /**
             * 判断图元是否可见
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isVisible(data: Data): boolean;

            /**
             * 无效拓扑，并调用延时刷新，{@link graph.GraphView#invalidate invalidate}的缩写
             * @param {number} delay 延迟刷新的间隔事件(单位:ms)
             */
            iv(delay?: number): void;

            /**
             * 传入HTML事件对象，将事件坐标转换为拓扑中的逻辑坐标，{@link graph.GraphView#getLogicalPoint getLogicalPoint}的缩写
             * @param {Event} event 事件对象
             * @returns {Object}
             */
            lp(event: Object): Point;

            /**
             * 平移拓扑以确保该图元在可见区域内
             * @param {Data} data 图元
             */
            makeVisible(data: Data): void;

            /**
             * 平移拓扑以确保该图元在可见区域中心
             * @param data 
             * @param anim 
             * @param retry 
             * @returns {AnimInstance}
             */
            makeCenter(data: Data, anim?: boolean | AnimOption, retry?: boolean): AnimInstance;

            /**
             * 增加交互事件监听器，{@link graph.GraphView#addInteractorListener addInteractorListener}的缩写
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
             * @example 
             * //示例：
             * graphView.mi(function(event) {
             * 		//event格式：
             * 		{
             * 			//clickData, doubleClickData, clickBackground, doubleClickBackground,
             * 			//beginRectSelect, betweenRectSelect, endRectSelect, beginMove, betweenMove, endMove,
             * 			//beginPan, betweenPan, endPan, beginEditRect, betweenEditRect, endEditRect, beginEditPoint, betweenEditPoint, endEditPoint
             * 			//beginEditRotation, betweenEditRotation, endEditRotation, moveLeft, moveRight, moveUp, moveDown, toggleNote, toggleNote2
             * 			kind: 'clickData',//事件类型
             * 			data: data,//事件相关的数据元素
             * 			part: "part",//事件的区域,icon、label等
             * 			event: e//html原生事件
             * 		}
             * });
             */
            mi(listener: Function, scope?: Object, ahead?: boolean): void;

            /**
             * 移动选中模型中图元的位置
             * @param {number} offsetX 水平移动值
             * @param {number} offsetY 垂直移动值
             */
            moveSelection(offsetX: number, offsetY: number): void;

            /**
             * 整体移动所有传入图元位置
             * @param datas 
             * @param offsetX 水平移动值
             * @param offsetY 垂直移动值
             */
            moveDatas(datas: Array<Data> | List, offsetX: number, offsetY?: number): void;

            /**
             * 增加自身属性变化事件监听器，{@link graph.GraphView#addPropertyChangeListener addPropertyChangeListener}的缩写
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
             */
            mp(listener: Function, scope?: Object, ahead?: boolean): void;

            /**
             * 自动布局动画结束后时回调，可重载做后续处理
             */
            onAutoLayoutEnded(): void;

            /**
             * 单击拓扑背景时回调，可重载做后续处理
             * @param {Event} event 事件对象
             */
            onBackgroundClicked(event: Object): void;

            /**
             * 双击拓扑背景时回调，默认调用upSubGraph()进入上一层子网，可重载改变默认逻辑或做后续处理
             * @param {Event} event 事件对象
             */
            onBackgroundDoubleClicked(event: Object): void;

            /**
             * 当前子网变化时回调，默认实现调用reset()恢复默认缩放和平移值，可重载改变默认逻辑或做后续处理
             * @param {Event} event 事件对象
             */
            onCurrentSubGraphChanged(event: Object): void;

            /**
             * 双击 CSGBox 时回调
             * @param csgBox 
             * @param event 
             * @param part 
             */
            onCSGBoxDoubleClicked(csgBox: CSGBox, event: MouseEvent, part?: string): void;

            /**
             * 双击 DoorWindow 时回调
             * @param csgBox 
             * @param event 
             * @param part 
             */
            onDoorWindowDoubleClicked(csgBox: CSGBox, event: MouseEvent, part?: string): void;

            /**
             * 属性变化回调函数，可重载做后续处理
             * @param {Object} event 属性变化事件
             * @example //event格式：
             * {
             * 	   property: 'name',//发生变化的属性
             * 	   oldValue: 'oldValue',//旧值
             * 	   newValue: 'newValue',''新值
             * 	   data: data//发生变化的data
             * }
             *
             */
            onPropertyChanged(event: any): void;

            /**
             * 选择模型共享变化时回调
             */
            onSelectionModelSharedChanged(): void;

            /**
             * 放大
             * @param point 
             */
            pinchZoomIn(point: Point): void;

            /**
             * 缩小
             * @param point 
             */
            pinchZoomout(point: Point): void;

            /**
             * 判断节点是否可交互时是否阻止默认图纸交互行为
             * @param data 
             * @returns {boolean}
             */
            preventDefaultWhenInteractive(data: Data): boolean;

            /**
             * 返回数据模型的序列化内容
             * @param space 缩进间隔
             * @returns {string}
             */
            serialize(space?: number): string;

            /**
             * 返回数据模型的序列化属性的内容
             * @param name 
             * @param value 
             * @param serliazer 
             */
            serializeProperty(name: string, value: any, serliazer: JSONSerializer): any;

            /**
             * 图元被点击时回调，可重载做后续处理
             * @param {Data} data 被点击的图元
             * @param {Event} e 事件对象
             */
            onDataClicked(data: Data, e: Object): void;

            /**
             * 图元被双击时回调，可重载做后续处理
             * @param {Data} data 双击的图元
             * @param {Event} e 事件对象
             */
            onDataDoubleClicked(data: Data, e: Object): void;

            /**
             * 连线图元被双击时回调，默认调用edge.toggle()，可重载改变默认逻辑或做后续处理
             * @param {Edge} edge 连线
             * @param {Event} e 事件对象
             */
            onEdgeDoubleClicked(edge: Edge, e: Object): void;

            /**
             * 组类型图元被双击时回调，默认实现调用group.toggle()，可重载改变默认逻辑或做后续处理
             * @param {Group} group Group对象
             * @param {Event} e 事件对象
             */
            onGroupDoubleClicked(group: Group, e: Object): void;

            /**
             * 移动图元位置结束时回调，可重载做后续处理
             */
            onMoveEnded(): void;

            /**
             * 手抓图平移拓扑图结束时回调，可重载做后续处理
             */
            onPanEnded(): void;

            /**
             * 触屏进行双指缩放结束时回调，可重载做后续处理
             */
            onPinchEnded(): void;

            /**
             * 框选结束时回调，可重载做后续处理
             */
            onRectSelectEnded(): void;

            /**
             * 选中变化时回调，默认实现会使得该选中图元出现在拓扑图上的可见范围
             * @param {Event} event 选中变化事件对象
             */
            onSelectionChanged(event: Object): void;

            /**
             * 子网图元被双击时回调，默认实现进入子网
             * @param {SubGraph} subGraph 子网对象
             * @param {Event} event 事件对象
             */
            onSubGraphDoubleClicked(subGraph: SubGraph, event: Object): void;

            /**
             * 平移动画结束时回调，可重载做后续处理
             */
            onTranslateEnded(): void;

            /**
             * 图元可见状态发生变化时回调，可重载做后续处理
             * @param {Data} data 图元
             * @param {boolean} newVisible 新的可见状态
             */
            onVisibleChanged(data: Data, newVisible: boolean): void;

            /**
             * 缩放动画结束时回调
             */
            onZoomEnded(): void;

            /**
             * 判断图元是否在矩形范围内
             * @param {Data} data 图元
             * @param {Object} rect 矩形
             * @returns {boolean}
             */
            rectContains(data: Data, rect: Rect): boolean;

            /**
             * 判断图元与矩形范围是否相交
             * @param {Data} data 图元
             * @param {Object} rect 矩形
             * @returns {boolean}
             */
            rectIntersects(data: Data, rect: Rect): boolean;

            /**
             * 重绘拓扑，rect参数为空时重绘拓扑中的所有图元，否则重绘矩形范围内的图元
             * @param {Object} [rect] 矩形范围
             */
            redraw(rect: Rect): void;

            /**
             * 删除底层Painter
             * @param {Object} painter Painter类
             */
            removeBottomPainter(painter: Function | Object): void;

            /**
             * 删除交互事件监听器
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             */
            removeInteractorListener(listener: Function, scope?: Object): void;

            /**
             * 删除自身属性变化事件监听器
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             */
            removePropertyChangeListener(listener: Function, scope?: Object): void;

            /**
             * 删除所有选中的图元
             */
            removeSelection(): void;

            /**
             * 删除顶层Painter
             * @param {Object} painter Painter类
             */
            removeTopPainter(painter: Object | Function): void;

            /**
             * 删除视图事件监听器
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             */
            removeViewListener(listener: Function, scope?: Object): void;

            /**
             * 重置拓扑状态，将zoom设为1，translate设为0
             */
            reset(): void;

            /**
             * 提供一个回调函数倒序遍历此拓扑中的图元，与DataModel上的each方法不同，此方法还考虑了拓扑中的Layer，从高Layer向低Layer遍历
             * @param {Function} func 遍历函数
             * @param {Object} [scope] 函数域
             * @example 
             * graphView.reverseEach(function(data) {
             *      console.log(data: Data);
             * });
             */
            reverseEach(func: (data: Data) => void, scope?: Object): void;

            /**
             * 选中拓扑中所有图元
             */
            selectAll(): void;

            /**
             * 设置锚点可编辑过滤器，可重载自定义，如禁用所有锚点编辑 setAnchorEditableFunc(() => false);
             * @param func 
             */
            setAnchorEditableFunc(func: Function): void;

            /**
             * 设置是否自动隐藏滚动条
             * @param {boolean} v
             */
            setAutoHideScrollBar(v: boolean): void;


            /**
             * 设置当选中图元时，是否自动平移拓扑以确保该图元出现在可见区域内
             * @param {boolean} v
             */
            setAutoMakeVisible(v: boolean): void;


            /**
             * 设置自动滚动区域大小，当鼠标距离拓扑边缘小于这个值时，拓扑自动滚动(调整translateX或translateY)
             * @param {boolean} v
             */
            setAutoScrollZone(v: boolean): void;

            /**
             * 设置当前子网
             * @param {SubGraph} subGraph 子网对象
             */
            setCurrentSubGraph(subGraph: SubGraph): void;

            /**
             * 设置当前的连接动作类型，配合 Default 上的 getConnectAction 和 setConnectAction 使用
             */
            setCurrentConnectActionType(actionType: string): void;

            /**
             * 设置 css 的鼠标样式，cursor
             * @param style 
             */
            setCursor(style: string): void;

            /**
             * 设置 css 的默认鼠标样式，cursor
             * @param style 
             */
            setDefaultCursor(style: string): void;

            /**
             * 设置编辑交互器
             * @param interactor 交互器
             */
            setEditInteractor(interactor: any): void;

            /**
             * 设置编辑样式
             * @param key 
             * @param value 
             * @param base 
             */
            setEditStyle(key: string, value: any, base?: any): void;

            /**
             * 设置视图聚焦
             */
            setFocus(event?: UIEvent): void;

            /**
             * 设置绑定的数据模型
             * @returns {DataModel} 数据模型
             */
            setDataModel(dataModel: DataModel): void;

            /**
             * 设置组件是否处于不可用状态，处于不可用状态时不能进行任何操作并且会遮挡一层蒙板
             * @param {boolean} value 是否禁用组件
             * @param {string} [iconUrl] 蒙板上显示的icon的路径
             */
            setDisabled(value: boolean, iconUrl?: string): void;
            /**
             * 设置拓扑中的图元是否可编辑
             * @param {boolean} editable
             */
            setEditable(editable: boolean): void;

            /**
             * 设置编辑过滤器函数
             * @param {Function} func 过滤器函数
             */
            setEditableFunc(func: Function): void;

            /**
             * 设置编辑交互器中编辑点的背景色
             * @param {color} color 颜色值
             */
            setEditPointBackground(color: string): void;

            /**
             * 设置编辑交互器中编辑点的边框颜色
             * @param {color} color 颜色值
             */
            setEditPointBorderColor(color: string): void;

            /**
             * 设置编辑交互器中编辑点的尺寸
             * @param {number} size 编辑点尺寸
             */
            setEditPointSize(size: number): void;

            /**
             * 设置悬停延迟时间，若无设置使用 ht.Default.hoverDelay
             */
            setHoverDelay(hoverDelay: number): void;

            /**
             * 设置布局高度
             * @param {number} height 高度值
             */
            setHeight(height: number): void;

            /**
             * 设置交互器
             * @param {List} interactors 交互器对象集合
             */
            setInteractors(interactors: List | Array<Object>): void;

            /**
             * 定义拓扑中的层，参数为数组，数组中每个元素代表一个层，层在数组中的索引越大，在拓扑中就越靠上显示<br>
             * 注意，图元的默认layer是0，因此如果定义的层中不包含0，所有的图元默认将不可见
             * @param {Array} layers 层数组
             * @example
             * graphView.setLayers([0, 1, 'Layer2']);
             * node.setLayer(1);
             * node2.setLayer('Layer2');
             */
            setLayers(layers: Array<Object>): void;

            /**
             * 设置移动过滤器函数
             * @param {Function} func 过滤器函数
             */
            setMovableFunc(func: Function): void;

            /**
             * 设置是否可以通过鼠标拖拽进行平移操作
             * @param {boolean} v 是否可平移
             */
            setPannable(v: boolean): void;

            /**
             * 设置点编辑(Shape、Edge等)过滤器函数
             * @param {Function} func 过滤器函数
             */
            setPointEditableFunc(func: Function): void;

            /**
             * 设置大小编辑过滤器函数
             * @param {Function} func 过滤器函数
             */
            setRectEditableFunc(func: Function): void;

            /**
             * 设置拓扑上是否允许框选操作
             * @param {boolean} v
             */
            setRectSelectable(v: boolean): void;

            /**
             * 设置框选选择框的背景色
             * @param {color} color 颜色值
             */
            setRectSelectBackground(color: string): void;

            /**
             * 设置框选选择框的边框颜色
             * @param {color} color 颜色值
             */
            setRectSelectBorderColor(color: string): void;

            /**
             * 设置提示是否可用
             * @param enable 
             */
            setToolTipEnabled(enable: boolean): void;

            /**
             * 设置拓扑上是否允许通过空格将拓扑的缩放和平移值复位
             * @param {boolean} v
             */
            setResettable(v: boolean): void;

            /**
             * 设置旋转编辑过滤器函数
             * @param {Function} func 过滤器函数
             */
            setRotationEditableFunc(func: Function): void;

            /**
             * 设置滚动条颜色
             * @param {color} color 颜色值
             */
            setScrollBarColor(color: string): void;

            /**
             * 设置滚动条宽度
             * @param {number} size 宽度值
             */
            setScrollBarSize(size: number): void;

            /**
             * 设置滚动条是否可见
             * @param {boolean} visible
             */
            setScrollBarVisible(visible: boolean): void;

            /**
             * 设置选择过滤器函数
             * @param {Function} func 过滤器函数
             */
            setSelectableFunc(func: Function): void;

            /**
             * 设置拓扑是否共享选中模型
             * @param {boolean} v
             */
            setSelectionModelShared(v: boolean): void;

            /**
             * 设置拓扑水平和垂直平移值
             * @param x 水平平移值
             * @param y 垂直平移值
             * @param anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             */
            setTranslate(x: number, y: number, anim?: boolean | AnimOption): void;

            /**
             * 设置拓扑水平平移值
             * @param {number} x 水平平移值
             */
            setTranslateX(x: number): void;

            /**
             * 设置拓扑垂直平移值
             * @param {number} y 垂直平移值
             */
            setTranslateY(y: number): void;

            /**
             * 设置可见过滤器
             * @param {Function} func 过滤器函数
             */
            setVisibleFunc(func: Function): void;

            /**
             * 设置布局宽度
             * @param {number} width 宽度值
             */
            setWidth(width: number): void;

            /**
             * 设置拓扑缩放值
             * @param value 缩放值
             * @param anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             * @param point 缩放中心点的坐标
             */
            setZoom(value: number, anim?: boolean | AnimOption, point?: Point): void;

            /**
             * 显示滚动条
             */
            showScrollBar(): void;

            /**
             * 开启调试面板
             */
            showDebugTip(): void;

            /**
             * 获取选中模型，{@link graph.GraphView#getSelectionModel getSelectionModel}的缩写
             * @returns {SelectionModel}
             */
            sm(): SelectionModel;

            /**
             * 将拓扑导出为canvas
             * @param background 背景色
             * @param zoom 缩放值
             * @param canvas 指定canvas，不指定则创建新的canvas
             */
            toCanvas(background?: string, zoom?: number, canvas?: HTMLCanvasElement): HTMLCanvasElement;

            /**
             * 将序列化数据转化成JSON格式对象
             * @returns {Object}
             */
            toJSON(): Object;

            /**
             * 退出当前一级 subGraph 到上一级
             */
            upSubGraph(): void;
            /**
             * 将拓扑导出为base64格式字符串
             * @param background 背景色
             * @param type 图片格式，默认 image/png
             * @param zoom 缩放值，默认为 gv 的缩放值
             * @param canvas 指定canvas，不指定则创建新的canvas
             */
            toDataURL(background?: string, type?: string, zoom?: number, canvas?: HTMLCanvasElement): string;

            /**
             * 在当前值基础上增加水平和垂直平移值
             * @param x 新增的水平平移值
             * @param y 新增的垂直平移值
             * @param anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             */
            translate(x: number, y: number, anim?: boolean | AnimOption): void;

            /**
             * 获取或设置水平平移值，没有参数时相当于{@link graph.GraphView#getTranslateX getTranslateX}，有参数时相当于{@link graph.GraphView#setTranslateX setTranslateX}
             * @param {number} value 平移值
             * @returns {number}
             */
            tx(value?: number): number;

            /**
             * 获取或设置垂直平移值，没有参数时相当于{@link graph.GraphView#getTranslateY getTranslateY}，有参数时相当于{@link graph.GraphView#setTranslateY setTranslateY}
             * @param {number} value 平移值
             * @returns {number}
             */
            ty(value?: number): number;

            /**
             * 删除交互事件监听器，{@link graph.GraphView#removeInteractorListener removeInteractorListener}的缩写
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             */
            umi(listener: Function, scope?: Object): void;

            /**
             * 删除自身属性变化事件监听器，{@link graph.GraphView#removePropertyChangeListener removePropertyChangeListener}的缩写
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             */
            ump(listener: Function, scope?: Object): void;

            /**
             * 立刻刷新拓扑
             */
            validate(): void;

            /**
             * 放大拓扑
             * @param anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             * @param point 缩放中心点的坐标
             */
            zoomIn(anim?: boolean | AnimOption, point?: Point): void;

            /**
             * 缩小拓扑
             * @param anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             * @param point 缩放中心点的坐标
             */
            zoomOut(anim?: boolean | AnimOption, point?: Point): void;

            /**
             * 将拓扑缩放值改为1
             * @param anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             * @param point 缩放中心点的坐标
             */
            zoomReset(anim?: boolean | AnimOption, point?: Point): void;

            /**
             * 返回节点选中边框宽度，可重写逻辑
             * @param {Data} data 节点
             * @returns {number}
             */
            getSelectWidth(data: Data): number;

            /**
             * 设置拓扑是否可以通过鼠标滚轮或者两指缩放
             * @param {boolean} zoomable 是否可缩放
             */
            setZoomable(zoomable: boolean): void;

            /**
             * 以传入的参数作为中心点放大
             * @param {Point} point 中心点
             */
            scrollZoomIn(point: Point): void;

            /**
             * 以传入的参数作为中心点缩小
             * @param {Point} point 中心点
             */
            scrollZoomOut(point: Point): void;

            /**
             * 更新背景
             */
            updateBackground(): void;

            /**
             * 更新 DOM 追加矩阵，如果是对 gv 所在 div 一路上去的所有路径上的 div 设置过 css transform 需要设置
             */
            updateDOMAppendMatrix(): void;

            /**
             * 更新图层
             */
            updateLayers(): void;

            /**
             * 重绘
             */
            redraw(): void;

            /**
             * 销毁场景
             * @since 7.7.1
             */
            dispose(): void;
        }

        export class Interactor {
            /**
             * 拓扑组件
             */
            _graphView: ht.graph.GraphView;

            /**
             * 添加事件监听
             * 交互器遍历自身的 handle_xxx 函数，如果发现 xxx 匹配某种事件类型，会增加相应的事件监听
             * 例如：
             * handle_keydown keydown 事件处理函数
             */
            addListeners(): void;

            autoScroll(event?: UIEvent): void;

            /**
             * 拓扑组件
             */
            gv: ht.graph.GraphView;

            constructor(gv: ht.graph.GraphView);

            /**
             * 获取类声明(构造函数)
             * @returns {Function}
             */
            getClass(): Function;

            /**
             * 获取类全名
             * @returns {string}
             */
            getClassName(): string;

            /**
             * 获取父类声明(构造函数)，继承类时可以用来调用父类构造或函数
             * @returns {Function} 父类声明(构造函数)
            */
            getSuperClass(): Function;

            /**
             * 获取拓扑组件的根层div
             * @returns {HTMLDivElement}
             */
            getView(): HTMLDivElement;

            /**
             * 安装函数
             */
            setUp(): void;

            /**
             * 卸载函数
             */
            tearDown(): void;

            /**
             * 默认为空函数，在 tearDown 中执行
             */
            clear(): void;

            /**
             * 派发交互器事件
             * @param event 
             */
            fi(event: any): void;

            /**
             * 设置鼠标样式
             * @param cursor  
             */
            setCursor(cursor: string): void;

            /**
             * 启动拖拽
             * @param event 
             */
            startDragging(event: Event): void;

            /**
             * 清除拖拽
             */
            clearDragging(): void;

            /**
             * 移除事件监听
             */
            removeListeners(): void;
        }


        /**
         * 实现GraphView手抓图、Group双击展开合并、进出SubGraph、EdgeGroup展开合并等基本交互功能
         * @param {graph.GraphView} graphView 绑定拓扑组件
         * @constructor
         * @extends {graph.Interactor}
         */
        export class DefaultInteractor extends Interactor {
            constructor(graphView: graph.GraphView);
        }

        /**
         * 实现拖拽移动图元的交互功能
         * @param {graph.GraphView} graphView 绑定拓扑组件
         * @constructor
         * @extends {graph.Interactor}
         */
        export class MoveInteractor extends Interactor {
            constructor(graphView: graph.GraphView);
        }

        /**
         * 实现单击选择和拖拽框选功能
         * @param {graph.GraphView} graphView 绑定拓扑组件
         * @constructor
         * @extends {graph.Interactor}
         */
        export class SelectInteractor extends Interactor {
            constructor(graphView: graph.GraphView);
        }

        /**
         * 实现对图元的大小、旋转以及多边形编辑功能
         * @param {graph.GraphView} graphView 绑定拓扑组件
         * @constructor
         * @extends {graph.Interactor}
         */
        export class EditInteractor extends Interactor {
            constructor(graphView: graph.GraphView);

            /** 
             * 获取是否绘制指导线
             */
            get alignmentGuideEnabled(): boolean;
            /** 
             * 设置是否绘制指导线
             */
            set alignmentGuideEnabled(value: boolean);

            /** 
             * 获取是否绘制网格
             */
            get gridEnabled(): boolean;
            /**
             * 设置是否绘制网格
             */
            set gridEnabled(value: boolean);

            /** 
             * 获取网格对象
             */
            get gridGuide():any;

            /**
             * 设置悬浮节点
             */
            get hoverData(): Data;

            /**
             * 获取悬浮节点
             */
            set hoverData(data: Data);

            /**
             * 设置样式
             * @param name 样式名
             * @param value 样式值
             */
            setStyle(name: string, value: any): void;

            handle_mousedown(e: MouseEvent): void;
            handleWindowMouseMove(e: MouseEvent): void;
            handleWindowMouseUp(e: MouseEvent): void;
            redraw(): void;
        }
        /**
         * 实现触摸屏上Touch交互
         * @param {graph.GraphView} graphView 绑定拓扑组件
         * @param {Object} params 交互参数
         * @constructor
         * @extends {graph.Interactor}
         * @example 
         * //params参数格式：
         * {
         * 	   selectable: true|false,//是否启用选择功能
         * 	   movable: true|false,//是否启用移动功能
         * 	   pannable: true|false,//是否启用pan功能
         * 	   pinchable: true|false,//是否启用双指pinch缩放
         * 	   editable: true|false,//是否启用编辑功能
         * }  
         *
         */
        export class TouchInteractor extends Interactor {
            constructor(graphView: graph.GraphView, params?: any);
        }

        export class ScrollBarInteractor extends Interactor {
            constructor(graphView: graph.GraphView);
        }

        /**
         * 文本编辑功能
         * @constructor
         */
        export class TextEditInteractor extends Interactor {
            constructor(view?: graph.GraphView)
        }

    }
    /**
     * 3D渲染引擎包，与3D渲染引擎相关的类皆在此包下
     */
    namespace graph3d {


        /**
         * 3D渲染引擎组件，可视化呈现数据模型的三维环境场景
         * @param {DataModel} dataModel 绑定的数据模型
         * @constructor
         */
        export class Graph3dView {

            constructor(dataModel?: DataModel);

            /**
             * 阴影信息
             */
            shadowMap: any;

            /**
             * 获取阴影信息
             * @since 7.7.0
             * @returns {any}
             */
            getShadowMap(): any;

            /**
             * 设置阴影 Y 轴角度
             * @param {number} z Y 轴角度
             */
            setShadowDegreeZ(z: number): void;

            /**
             * 获取阴影 Y 轴角度，默认是 -10
             * @returns {number} 
             */
            getShadowDegreeZ(): number;

            /**
             * 设置阴影 X 轴角度
             * @param {number} x X 轴角度
             */
            setShadowDegreeX(x: any): void;

            /**
             * 获取阴影 X 轴角度， 默认是 30
             * @returns {number} 
             */
            getShadowDegreeX(): number;

            /**
             * 设置阴影柔化半径
             * @param {number} radius 
             */
            setShadowRadius(radius: number): void;

            /**
             * 获取阴影柔化半径，默认 0.1
             * @returns {number}  
             */
            getShadowRadius(): number;

            /**
             * 设置阴影柔化类型 none：无，hard：硬，软：soft
             * @param type 
             */
            setShadowType(type: any): void;

            /**
             * 获取阴影柔化类型  none：无，hard：硬，软：soft，默认是 hard
             * @returns {string} 
             */
            getShadowType(): string;

            /**
             * 设置阴影 bias 偏移
             * @param {number} bias bias 偏移
             */
            setShadowBias(bias: number): void;

            /**
             * 获取阴影 bias 偏移，默认是 -0.005
             * @returns {number} bias 偏移
             */
            getShadowBias(): number;

            /**
             * 设置阴影强度
             * @param intensity 
             */
            setShadowIntensity(intensity: any): void;

            /**
             * 获取阴影强度， 默认是0.3
             * @returns {number} 获取阴影强度
             */
            getShadowIntensity(): number;

            /**
             * 设置阴影质量 low：低，medium：中，high：高，ultra：极高
             * @param quality 
             */
            setShadowQuality(quality: any): void;

            /**
             * 获取阴影质量 low：低，medium：中，high：高，ultra：极高，默认是 high
             * @returns {string} 
             */
            getShadowQuality(): string;

            /**
             * 获取阴影区域，默认是 [1.4, 0, 0, 443.40500673763256]
             * @returns {number[]} 阴影区域
             */
            getShadowBounding(): number[];

            /**
             * 获取当前的阴影区域，默认是 [1.4, 0, 0, 443.40500673763256]
             * @returns {number[]} 阴影区域
             */
            getCurrentShadowBounding(): number[];

            /**
             * 设置阴影区域
             * @param {any[]} bounding 
             * @example
             * //示例：
             * g3d.setShadowBounding([
             *   1, // 阴影区域 x 轴位置 
             *   0, // 阴影区域 y 轴位置 
             *   0, // 阴影区域 z 轴位置 
             *   443 // 阴影区域大小
             * ])
             */
            setShadowBounding(bounding: any[]): void;

            /**
             * 开启阴影功能，可传入阴影的参数对象，也可以不传
             * @param shadow 
             * @example
             * g3d.enableShadow({
                quality: 'ultra', // 质量
                intensity: 0.3, // 强度
                bias: -0.01, // 偏移
                type: 'soft', // 柔化类型
                radius: 0, // 柔化半径
                degreeX: -82, // X 轴方向上的角度
                degreeZ: 23, // Z 轴方向上的角度
                bounding: '' // 阴影区域
             * })
             */
            enableShadow(shadow?: any): void;

            /**
             * 关闭阴影功能
             */
            disableShadow(): void;

            /**
             * 开启 OIT
             * @since 7.7.0
             * @returns {boolean}
             */
            enableOIT(): boolean;

            /**
             * 禁用 OIT
             * @since 7.7.0
             * @returns {boolean}
             */
            disableOIT(): boolean;

            /**
             * 销毁场景
             * @since 7.7.0
             */
            dispose(immediately?: boolean): void;

            /**
             * 销毁所有程序
             * @since 7.7.0
             */
            disposeAllPrograms(): void;

            /**
             * 刷新阴影
             */
            refreshShadow(): void;

            acquireProgram(): void;

            /**
             * 根据层级名称设置层级信息
             * @param layerName 层级名称 
             * @param info 层级信息
             * @example
             * g3d.setRenderLayerInfo('main',{
                    "mask": 1,
                    "priority": 10000, // 优先等级，数值类型，值越大表示越上层
                    "clearDepth": false, //是否清除深度后绘制
                    "ignore": false // 优先等级，数值类型，值越大表示越上层
                })
             */
            setRenderLayerInfo(layerName: string, info: Object): void;


            /**
             * 设置层级信息
             * @param layerInfo 层级信息
             * @example
             * g3d.setRenderLayerInfoMap({
                    "main": {
                        "mask": 1,
                        "priority": 10000, // 优先等级，数值类型，值越大表示越上层
                        "clearDepth": false, //是否清除深度后绘制
                        "ignore": false // 优先等级，数值类型，值越大表示越上层
                    }
                })
             */
            setRenderLayerInfoMap(layerInfo: Object): void;

            /**
             * 根据层级名称获取层级信息
             * @param layerName 级名称
             * @returns Object
             */
            getRenderLayerInfo(layerName: string): Object;

            /**
             * 获取层级信息
             * @returns Object
             */
            getRenderLayerInfoMap(): Object;

            /**
             * 添加摄像头
             * @param camera 
             */
            addCamera(camera: any): void;

            /**
             * 设置鼠标样式
             * @param style 鼠标样式
             */
            setCursor(style: string): void;

            /**
             * 设置是否开启透明排序
             * @param isSort 
             */
            setSortable(isSort: boolean): void;

            /**
             * 设置透明排序函数
             * @param func 排序函数
             * @example
             * g3d.setSortFunc((a, b) => {}) 
             */
            setSortFunc(func: Function): void;

            /**
             * 增加交互事件监听器
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
             * @example 
             * //示例：
             * graph3dView.addInteractorListener(function(event) {
             * 		//event格式：
             * 		{
             * 			kind: 'clickData',//事件类型
             * 			data: data,//事件相关的数据元素
             * 			part: "part",//事件的区域,icon、label等
             * 			event: e//html原生事件
             * 		}
             * });
             */
            addInteractorListener(listener: Function, scope?: Object, ahead?: boolean): void;

            /**
             * 增加自身属性变化事件监听器
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
             */
            addPropertyChangeListener(listener: Function, scope?: Object, ahead?: boolean): void;

            /**
             * 监听视图事件，如布局、刷新等
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
             */
            addViewListener(listener: Function, scope?: Object, ahead?: boolean): void;

            /**
             * 将组件加入到指定的 DOM 元素底下，不指定则加入到 document.body 下
             * @param parentNode 父 DOM,默认为 document.body
             */
            addToDOM(parentNode?: HTMLDivElement): void;

            bindEnvMap(gl: WebGLRenderingContext): void;

            /**
             * 检测事件是否在 note 位置上
             * @param event 鼠标事件
             * @param data 节点
             * @param part 
             * @returns {boolean}
             */
            checkDoubleClickOnNote(event: MouseEvent, data: Data, part: string): boolean;

            /**
             * 检测事件是否旋转
             * @param event 鼠标事件
             * @param data 节点
             * @param part 
             */
            checkDoubleClickOnRotation(event: MouseEvent, data: Data, part: string): boolean;

            /**
             * 统计帧率
             * @returns {number}
             */
            countFrame(): number;

            /**
             * 删除指定贴图
             * @param name 
             */
            deleteTexture(name: string): void;

            /**
             * 绘制反射
             * @param gl 画笔对象
             */
            drawReflectors(gl: any): void;

            /**
             * 绘制天空
             * @param gl 画笔对象
             * @param prg WebGLProgram
             * @param pickColorMap 选择颜色映射
             */
            drawSky(gl: any, prg: any, pickColorMap: any): void;

            /**
             * 关闭ToolTip功能
             */
            disableToolTip(): void;

            /**
             * 获取{@link SelectionModel#getDataModel getDataModel}的缩写
             */
            dm(): DataModel;

            /**
             * 设置数据模型 {@link SelectionModel#getDataModel getDataModel}的缩写
             * @returns {DataModel} dataModel
             */
            dm(dataModel: DataModel): void;

            /**
             * 反序列化
             * @param url 反序列化内容，可为 JSON 对象，JSON 格式字符串，JSON 路径
             * @param params params可为对象,包含如下属性，或者为回调函数;
             * setId: boolean, 保持 Node id 不变
             * finishFunc: function, 反序列化完成后的回调函数
             * justDatas: boolean, 只序列化节点
             * disableOnPreDeserialize: boolean, 取消执行 onPreDeserialize 方法
             * disableInit: boolean, 取消执行 init 方法
             * disableOnPostDeserialize: boolean, 取消执行 onPostDeserialize 方法
             * reset: boolean, 重置场景状态
             * @example 
             * view.deserialize('previews/index.json', function(json, dm, view, datas){
             * 
             * });
             */
            deserialize(url: string | Object, params?: deserializeParams | deserializeFinishFunc): void;

            /**
             * 开启或关闭后处理
             * @param keys 关键词 Bloom | Blur | Dof | HueSaturation，多个可以用英文逗号分割
             * @param enable 是否开启
             */
            enablePostProcessing(keys: string, enable: boolean): void;

            /**
             * 启用ToolTip
             */
            enableToolTip(): void;

            /**
             * 派发交互器事件
             * @param event 
             */
            fi(event: any): void;

            /**
             * 派发交互器事件
             * @param event 
             */
            fireInteractorEvent(event: any): void;

            /**
             * 派发属性变化事件，可使用fp的简写方式
             * @param property 属性
             * @param oldValue 旧值
             * @param newValue 新值
             * @param equalFunc 相等判断函数
             * @param params 其它参数
             */
            firePropertyChange(property: string, oldValue: any, newValue: any, equalFunc?: Function, params?: any): void;

            /**
             * 派发属性变化事件，firePropertyChange 方法的简写
             * @param property 属性
             * @param oldValue 旧值
             * @param newValue 新值
             * @param equalFunc 相等判断函数
             * @param params 其它参数
             */
            fp(property: string, oldValue: any, newValue: any, equalFunc?: Function, params?: any): void;

            /**
             * 派发视图事件
             * @param event 
             */
            fireViewEvent(event: any): void;

            /**
             * 获得节点染色值，默认返回 style 中的 body.color 属性，可重载自定义
             * @param data 节点
             * @returns {string}
             */
            getBodyColor(data: Data): string;

            /**
             * 获得传入节点的包围盒，若无传入节点则返回当前选中的节点的
             * @param {Node | Array<Node>} nodeList
             * @returns ｛min:[x,y,z],max:[x,y,z]}
             */
            getBoundingBox(nodeList?: Node | Array<Node>): any;

            /**
             * 获取场景中心信息，返回信息如 \{ length, width, height \}
             * @returns {Object}
             */
            getCenterInfo(): Object;

            /**
             * 获取类声明(构造函数)
             * @returns {Function} 类声明(构造函数)
             */
            getClass(): Function;

            /**
             * 获取类全名，继承Data并希望序列化时应该重写此方法返回子类的类名字符串
             * @returns {string}
             */
            getClassName(): string;

            /**
             * 获取父类声明(构造函数)，继承类时可以用来调用父类构造或函数
             * @returns {Function}
             */
            getSuperClass(): Function;

            /**
             * 获取透明排序函数
             * @returns {Function|undefined}
             */
            getSortFunc(): Function | undefined;

            /**
             * 获取色调映射，默认为：undefined。有4种类型：线性(linear)，reinhard，cineon，aces
             * @since 7.7.0
             * @returns {string|undefined}
             */
            getToneMapping(): string | undefined;

            /**
             * 获取色调映射曝光度
             * @since 7.7.0
             * @returns {number}
             */
            getToneMappingExposure(): number;

            getCoreInteractor(): any;

            /**
             * 获得节点三维绘制信息
             * @param {Data} data 节点
             */
            getData3dUI(data: Data): any;

            /**
             * 获得对应交互事件位置的节点，前提是节点必须可选中
             * @param event 鼠标事件
             * @returns {Data}
             */
            getDataAt(event: MouseEvent): Data;

            /**
             * 返回节点是否在高亮状态下，四种状态 true(是)、false(否)、selected(选中)、hover(移入)
             * @param data 节点
             * @returns {string|boolean}
             */
            getDataHighlightMode(data: Data): string | boolean;

            /**
             * 获取调试面板的 dom 元素
             * @returns {HTMLDivElement}
             */
            getDebugTip(): HTMLDivElement;

            /**
             * 获取设备像素比
             * @returns {number}
             */
            getDevicePixelRatio(): number;

            /**
            * 返回禁用遮罩层 div 
            * @returns {HTMLElement}
            */
            getDisabledDiv(): HTMLElement;

            /**
             * 获取环境光贴图
             * @returns {string}
             */
            getEnvmap(): string;

            /**
             * 获取环境光模式。两种模式：new|legacy
             * @returns {string}
             */
            getEnvmapType(): string;

            /**
             * 获取节点指定面的染色值，可重载自定义
             * @param data 
             * @param face 
             * @example
             * // 默认实现如下
             * function (data, face) {
                    returns data.s(face + '.blend') || data.s('all.blend');
                }
             * @returns {string}
             */
            getFaceBlend(data: Data, face: string): string;

            /**
             * 获取节点指定面的染色图贴，可重载自定义
             * @param data 节点
             * @param face 面
             * @example
             * // 默认实现如下
             *  function (data, face) {
                    returns data.s(face + '.blend.image') || data.s('all.blend.image');
                }
             * @returns {string}
             */
            getFaceBlendImage(data: Data, face: string): string;

            /**
             * 获取节点指定面的颜色，可重载自定义
             * @param data 
             * @param face 
             * @example
             * // 默认实现如下
             *  function (data, face) {
                    returns data.s(face + '.color') || data.s('all.color');
                }
             * @returns {string}
             */
            getFaceColor(data: Data, face: string): string;

            /**
             * 获取节点指定面被剔除后是否可选中，可重载自定义
             * @param data 
             * @param face 
             * @example
             * // 默认实现如下
             *  function (data, face) {
                    returns data.s(face + '.discard.selectable') || data.s('all.discard.selectable');
                }
             * @returns {boolean}
             */
            getFaceDiscardSelectable(data: Data, face: string): boolean;

            /**
             * 获取节点指定面贴图，可重载自定义
             * @param data 
             * @param face 
             * @example
             * // 默认实现如下
             *  function (data, face) {
                    returns data.s(face + '.image') || data.s('all.image');
                }
             * @returns {string}
             */
            getFaceImage(data: Data, face: string): string;

            /**
             * 获取节点指定面是否受光影响，可重载自定义
             * @param data 
             * @param face 
             * @example
             * // 默认实现如下
             *  function (data, face) {
                    returns data.s(face + '.light') || data.s('all.light');
                }
             * @returns {boolean}
             */
            getFaceLight(data: Data, face: string): boolean;

            /**
             * 获取节点指定面透明度，可重载自定义
             * @param data 
             * @param face 
             * @example
             * // 默认实现如下
             *  function (data, face) {
                    returns data.s(face + '.opacity') || data.s('all.opacity');
                }
             * @returns {number}
             */
            getFaceOpacity(data: Data, face: string): number;

            /**
             * 获取节点指定面反面颜色，可重载自定义
             * @param data 
             * @param face 
             * @example
             * // 默认实现如下
             *  function (data, face) {
                    returns data.s(face + '.reverse.color') || data.s('all.reverse.color');
                }
             * @returns {string}
             */
            getFaceReverseColor(data: Data, face: string): string;

            /**
             * 获取节点指定面反面是否可见，即背裁切，可重载自定义
             * @param data 
             * @param face 
             * @example
             * // 默认实现如下
             *  function (data, face) {
                    returns data.s(face + '.reverse.cull') || data.s('all.reverse.cull');
                }
             * @returns {boolean}
             */
            getFaceReverseCull(data: Data, face: string): boolean;

            /**
             * 获取节点指定面反面是否展示正面内容，即背拷贝，可重载自定义
             * @param data 
             * @param face 
             * @example
             * // 默认实现如下
             *  function (data, face) {
                    returns data.s(face + '.reverse.flip') || data.s('all.reverse.flip');
                }
             * @returns {boolean}
             */
            getFaceReverseFlip(data: Data, face: string): boolean;

            /**
             * 获取节点指定面反面是否透明，即背拷贝，可重载自定义
             * @param data 
             * @param face 
             * @example
             * // 默认实现如下
             *  function (data, face) {
                    returns data.s(face + '.transparent') || data.s('all.transparent');
                }
             * @returns {boolean}
             */
            getFaceTransparent(data: Data, face: string): boolean;

            /**
             * 获取节点指定面uv 定义，默认值[0,0, 0,1, 1,1, 1,0]，左旋转90度[1,0,  0,0, 0,1, 1,1]，右旋转90度[0,1, 1,1, 1,0, 0,0]，右旋转180度[1,1, 1,0, 0,0, 0,1]，左旋转180度：[0,1, 0,0, 1,0, 1,1]，可重载自定义
             * @param data 
             * @param face 
             * @example
             * // 默认实现如下
             *  function (data, face) {
                    returns data.s(face + '.uv') || data.s('all.uv');
                }
             * @returns {number[]}
             */
            getFaceUv(data: Data, face: string): number[];

            /**
             * 获取节点指定面uv偏移，格式为[0.5,0.5]
             * @param data 
             * @param face 
             * @example
             * // 默认实现如下
             *  function (data, face) {
                    returns data.s(face + '.uv.offset') || data.s('all.uv.offset');
                }
             * @returns {number[]}
             */
            getFaceUvOffset(data: Data, face: string): number[];

            /**
             * 获取节点指定面uv缩放，格式为[0.5,0.5]
             * @param data 
             * @param face 
             * @example
             * // 默认实现如下
             *  function (data, face) {
                    returns data.s(face + '.uv.scale') || data.s('all.uv.scale');
                }
             * @returns {number[]}
             */
            getFaceUvScale(data: Data, face: string): number[];

            /**
             * 获取节点指定面是否可见
             * @param data 
             * @param face 
             * @example
             * // 默认实现如下
             *  function (data, face) {
                    returns data.s(face + '.visible') || data.s('all.visible');
                }
             * @returns {boolean}
             */
            getFaceVisible(data: Data, face: string): boolean;


            /**
             * 获取流光染色模式。模式有：叠加RGB(addRGB)；叠加RGBA(addRGBA)；覆盖A(overrideA)；覆盖RGB(overrideRGB)；覆盖RGBA(overrideRGBA)；相乘RGB(multiplyRGB)；相乘RGBA(multiplyRGBA)
             * @returns {string} 模式
             */
            getFlowBlendMode(): string;

            /**
             * 获取雾化模式，可设置为线性linear、标准exp2两种模式
             * @returns {string} 
             */
            getFogMode(): string;

            /**
             * 获取雾化颜色值, 默认值为：white
             * @returns {string}
             */
            getFogColor(): string;

            /**
             * 获取雾化远端距离
             * @returns {number}
             */
            getFogFar(): number;

            /**
             * 获取雾化近端距离
             * @returns {number}
             */
            getFogNear(): number;

            /**
             * 获取雾化强度，默认值为：0.0005
             * @returns {number} 
             */
            getFogDensity(): number;

            /**
             * 获取视锥体
             * @returns {any}
             */
            getFrustum(): any;

            /**
             * 获取当前使用的 GL
             * @returns {any}
             */
            getGL(): any;

            /**
             * 获取头灯环境光比例，默认为0.7，即无论灯的角度，头灯都会贡献70%的环境光，剩下30%根据灯的角度决定强弱
             * @returns {number}
             */
            getHeadlightAmbientIntensity(): number;

            /**
             * 获取头灯的颜色
             * @returns {string}
             */
            getHeadlightColor(): string;

            /**
             * 获取头灯强度，默认为1，大于1增强，小于1减弱
             * @returns {number}
             */
            getHeadlightIntensity(): number;

            /**
             * 获取头灯影响范围，默认为0代表可照射到无穷远处，如果设置了值则光照射效果随物体远离光影而衰减
             * @returns {number}
             */
            getHeadlightRange(): number;

            /**
             * 获取头灯方向，跟随相机: camera，跟随阴影方向：shadow，任意方向：某一个点例如[0, -1, 0]。默认跟随相机 camera
             * @returns {string|Array}
             */
            getHeadlightDirection(): string | Array<number>;

            /**
             * 获取头灯材质系数，默认值为 0.5
             * @since 7.7.0
             * @returns {undefined|number}
             */
            getHeadlightRatioForPhysicalMaterial(): undefined | number;

            /**
             * 获取头灯所在的灯光组, 默认是0
             * @returns {string} 灯光组
             */
            getHeadlightGroup(): string | number;

            /**
             * 获取当前高亮的颜色，默认为rgba(190, 210, 250, 1)
             * @returns {string}
             */
            getHighlightColor(): string;

            /**
             * 获取当前高亮的边缘模糊，默认为 0.8
             * @returns {string}
             */
            getHighlightGlow(): string;

            /**
             * 获取当前高亮辅助类对象
             * @returns {any}
             */
            getHighlightHelper(): any;

            /**
             * 获取当前高亮的模式，默认为style。包括：disabled关闭高亮，selected选中高亮，hover悬浮高亮，style风格设置高亮
             * @returns {string}
             */
            getHighlightMode(): string;

            /**
             * 获取高亮类型
             * @returns {string} hard: 硬， soft 软
             */
            getHighlightType(): string;

            /**
             * 获取当前高亮的线宽，默认为0.8
             * @returns {number}
             */
            getHighlightWidth(): number;

            /**
             * 获取高亮强度，默认是 2
             * @returns {string} 高亮强度
             */
            getHighlightStrength(): string;

            /**
             * 返回交互事件位置的面信息，返回信息，返回格式如 \{ node, face \} ，face 可能是六面信息，也可能是 body note label
             * @param event 鼠标事件
             * @returns {Object}
             */
            getHitFaceInfo(event: MouseEvent): Object;

            /**
             * 计算鼠标射线与三维场景中由 point 和 normal 定义的平面的交点
             * @param eventOrPoint 鼠标事件或屏幕坐标点
             * @param ponit 平面上的任意一点，默认为[0,0,0]
             * @param normal 平面法向量，默认为[0,1,0]
             * @returns {number[]}
             */
            getHitPosition(eventOrPoint: any, ponit?: number[], normal?: number): number[];

            /**
             * 获取悬停延迟时间，若无设置使用 ht.Default.hoverDelay
             * @returns {number}
             */
            getHoverDelay(): number;

            /**
             * 获取图元在3d的移动范围，可取值xyz|xy|xz|yz|x|y|z
             * @param event 鼠标事件
             * @param data 节点
             * @returns {string}
             */
            getMoveMode(event: MouseEvent, data: Data): string;

            getMat(): any;

            /**
             * 获取 Project View Matrix
             * @returns {any}
             */
            getPVMatrix(): any;

            /**
             * 获取当前 Picker 的绘制精度
             * @returns {number}
             */
            getPickerResolution(): number;

            /**
             * 获取位置信息 \{ height, length, width \}
             * @param position 
             */
            getPositionInfo(position: any): any;

            /**
             * 获取贴图信息
             * @param name 名称
             * @param data 节点
             * @param part 
             * @returns {any}
             */
            getTexture(name: string, data: Data, part: string): any;

            /**
             * 获取后处理对象
             * @returns {any}
             */
            getPostProcessing(): any;

            /**
             * 获取后处理模块
             * @param name 
             * @returns {any}
             */
            getPostProcessingModule(name?: string): any;

            /**
             * 获取后处理具体模块的属性值
             * @param module 
             * @param name 
             * @returns {any}
             */
            getPostProcessingValue(module: string, name: string): any;

            /**
             * 获取当前场景的 Raycaster 射线检测器
             * @returns {any}
             */
            getRaycaster(): any;

            /**
             * 将屏幕坐标转换为视图坐标
             * @param event HTML事件对象
             * @returns {Point}
             */
            getLogicalPoint(event: MouseEvent): Point;

            /**
             * 当前渲染信息，建议通过g3d.showDebugTip 来获取
             * @returns {any}
             */
            getRenderInfo(): any;

            /**
             * 返回图元 3D 文字内容， 默认  returns data.getStyle('shape3d.text') || this.getLabel(data);
             * @param data 
             * @returns {string}
             */
            getShape3dText(data: Data): string;

            /**
             * 返回天空球节点
             * @returns {Node}
             */
            getSkyBox(): Node;

            /**
             * 获得管线长度
             * @param edgeOrPolyline 管线节点
             * @returns {number}
             */
            getLineLength(edgeOrPolyline: Shape | Edge): number;

            /**
             * 获得管线指定偏移值位置
             * @param edgeOrPolyline 管线
             * @param offset 偏移值，可用 getLineLength 获取总长度，范围为 0 ~ 总长
             * @returns {any}
             */
            getLineOffset(edgeOrPolyline: Shape | Edge, offset: number): any;

            /**
             * 或者节点 3D 绘制信息
             * @param data 节点
             * @returns {any}
             */
            getData3dUI(data: Data): any;

            /**
             * 获取截头锥体的宽高比
             * @returns {number}
             */
            getAspect(): number;

            /**
             * 获取x轴线颜色
             * @returns {color}
             */
            getAxisXColor(): string;

            /**
             * 获取y轴线颜色
             * @returns {color}
             */
            getAxisYColor(): string;

            /**
             * 获取z轴线颜色
             * @returns {color}
             */
            getAxisZColor(): string;

            /**
             * 根据批量名称获取批量信息
             * @param batchName 批量名称
             * @returns {Object}
             */
            getBatchInfo(batchName: string): Object

            /**
             * 获取批量信息对象
             * @returns {Object}
             */
            getBatchInfoMap(): Object;

            /**
             * 获取碰撞边界
             * @returns {Array}
             */
            getBoundaries(): Array<Object>;

            /**
             * 获取图元最终亮度，默认为1,大于1变亮，小于1变暗
             * @param {Data} data 图元
             * @returns {number}
             */
            getBrightness(data: Data): number;

            /**
             * 获取渲染的画布
             * @returns {HTMLCanvasElement} 画布
             */
            getCanvas(): HTMLCanvasElement;

            /**
             * 获取摄像头
             * @returns {any}
             */
            getCamera(): any;

            /**
             * 获取拓扑中心点
             * @returns {Array} 中心点坐标，格式：[x, y, z]
             */
            getCenter(): Array<number>;

            /**
             * 获取当前子网
             * @returns {SubGraph} 子网对象
             */
            getCurrentSubGraph(): SubGraph;

            /**
             * 传入逻辑坐标点或者交互event事件参数，返回当前点下的图元
             * @param {Object|Event} pointOrEvent 逻辑坐标点或交互事件对象(如鼠标事件对象)
             * @returns {Data} 点下的图元
             */
            getDataAt(pointOrEvent: Object): Data | null;

            /**
             * 传入逻辑坐标点或者交互event事件参数，返回当前点下的图元及part信息
             * @param {Object|Event} pointOrEvent 逻辑坐标点或交互事件对象(如鼠标事件对象)
             * @returns {Object} 图元和part信息
             */
            getDataInfoAt(pointOrEvent: Object): Object;

            /**
             * 获取绑定的数据模型
             * @returns {DataModel} 数据模型
             */
            getDataModel(): DataModel;

            /**
             * 获取矩形区域内的图元
             * @param {rect} rect 逻辑坐标区域
             * @returns {List}
             */
            getDatasInRect(rect: Rect): List;

            /**
             * 获取编辑过滤器函数
             * @returns {Function}
             */
            getEditableFunc(): Function;

            /**
             * 获取大小编辑控制条的颜色
             * @returns {color}
             */
            getEditSizeColor(): string;

            /**
             * 获取眼睛（或Camera）所在位置，默认值为[0, 300, 1000]
             * @returns {Array} 眼睛位置坐标，格式[x, y, z]
             */
            getEye(): Array<number>;

            /**
             * 获取远端截面位置，默认值为10000
             * @returns {number}
             */
            getFar(): number;

            /**
             * 获取垂直方向的视觉张角弧度，默认值为Math.PI/4
             * @returns {number}
             */
            getFovy(): number;

            /**
             * 获取网格线颜色
             * @returns {color}
             */
            getGridColor(): string;

            /**
             * 获取网格线间距
             * @returns {number}
             */
            getGridGap(): number;

            /**
             * 获取网格行列数，默认为40
             * @returns {number}
             */
            getGridSize(): number;

            /**
             * 获取拓扑组件的布局高度
             * @returns {number}
             */
            getHeight(): number;

            /**
             * 获取交互器
             * @returns {List}
             */
            getInteractors(): List;

            /**
             * 获取图元的label，用于在拓扑上显示文字信息，可重载返回自定义文字
             * @param {Data} data 图元
             * @returns {string} 图元label文字，默认返回data.s('label')||data.getName();
             */
            getLabel(data: Data): string;

            /**
             * 获取图元的第二个label，用于在拓扑上显示文字，可重载返回自定义文字
             * @param {Data} data 图元
             * @returns {string} 图元第二个label的文字，默认返回data.s('label2')
             */
            getLabel2(data: Data): string;

            /**
             * 获取图元的第二个label的背景色，可重载返回自定义颜色
             * @param {Data} data 图元
             * @returns {color} 图元第二个label的背景色，默认返回data.s('label2.background')
             */
            getLabel2Background(data: Data): string;

            /**
             * 获取图元的第二个label的文字颜色，可重载返回自定义颜色
             * @param {Data} data 图元
             * @returns {color} 图元第二个label的文字颜色，默认返回data.s('label2.color')
             */
            getLabel2Color(data: Data): string;

            /**
             * 获取图元label的背景色，可重载返回自定义颜色
             * @param {Data} data 图元
             * @returns {color} 图元label的背景色，默认返回data.s('label.background')
             */
            getLabelBackground(data: Data): string;

            /**
             * 获取图元label的文字颜色，可重载返回自定义颜色
             * @param {Data} data 图元
             * @returns {color} 图元label的文字颜色，默认返回data.s('label.color')
             */
            getLabelColor(data: Data): string;

            /**
             * 获取移动过滤器函数
             * @returns {Function}
             */
            getMovableFunc(): Function;

            /**
             * 获取移动漫游步进
             * @returns {number}
             */
            getMoveStep(): number;

            /**
             * 获取近端截面位置，默认值为10
             * @returns {number}
             */
            getNear(): number;

            /**
             * 获取图元的note，用于在拓扑上显示标注信息，可重载返回自定义文字
             * @param {Data} data 图元
             * @returns {string} 图元note文字，默认返回data.s('note')
             */
            getNote(data: Data): string;

            /**
             * 获取图元的第二个note，用于在拓扑上显示标注信息，可重载返回自定义文字
             * @param {Data} data 图元
             * @returns {string} 图元第二个note文字，默认返回data.s('note2')
             */
            getNote2(data: Data): string;

            /**
             * 获取图元的第二个note的背景色，可重载返回自定义颜色
             * @param {Data} data 图元
             * @returns {color} 图元第二个note的背景色，默认返回data.s('note2.background')
             */
            getNote2Background(data: Data): string;

            /**
             * 获取图元note的文字颜色，可重载返回自定义颜色
             * @param {Data} data 图元
             * @returns {color} 图元note的文字颜色，默认返回data.s('note.background')
             */
            getNoteBackground(data: Data): string;

            /**
             * 获取图元的透明度，可重载返回自定义透明度
             * @param {Data} data 图元
             * @returns {number} 图元透明度，默认返回data.s('opacity')
             */
            getOpacity(data: Data): number;

            /**
             * 获取正交投影宽度，默认为2000
             * @returns {number}
             */
            getOrthoWidth(): number;

            /**
             * 获取 OIT 的 render pass 数量
             * @returns {number}
             */
            getOITPassCount(count: number): number;

            /**
             * 获取框选选择框的背景色
             * @returns {color}
             */
            getRectSelectBackground(): string;

            /**
             * 获取旋转编辑过滤器函数
             * @returns {Function}
             */
            getRotationEditableFunc(): Function;

            /**
             * 获取选择过滤器函数
             * @returns {Function}
             */
            getSelectableFunc(): Function;

            /**
             * 获取选中模型
             * @returns {SelectionModel}
             */
            getSelectionModel(): SelectionModel;

            /**
             * 获取大小编辑过滤器
             * @returns {Function}
             */
            getSizeEditableFunc(): Function;

            /**
             * 获取组件内部的贴图映射表
             * @returns {Object}
             */
            getTextureMap(): Object;

            /**
             * 获取ToolTip文字，可重载返回自定义的toolTip文字
             * @param {Event} e 鼠标或Touch事件对象
             * @returns {string} toolTip文字，默认取出鼠标下的图元，然后返回其getToolTip()
             */
            getToolTip(e: Object): string;

            /**
             * 获取摄像头正上方向，该参数一般较少改动，默认值为[0, 1, 0]
             * @returns {Array} 格式：[x, y, z]
             */
            getUp(): Array<number>;

            /**
             * 获取拓扑组件的根层div
             * @returns {HTMLDivElement}
             */
            getView(): HTMLDivElement;

            /**
             * 获取视图比率
             * @param view 区域, 例如：[100，100，100]
             */
            getViewRatio(view: number[]): number;

            /**
             * 获取视图端口
             * @returns {number[]}
             */
            getViewport(): number[];

            /**
             * 返回图元线框信息
             * @param data 
             * @example 
             * {
                    color: data.s('wf.color'),
                    width: data.s('wf.width'),
                    mat: data.s('wf.mat'),
                    geometry: true
                }
             * @returns {Object}
             */
            getWireframeGeometry(data: Data): Object;

            /**
             * 获取可见过滤器函数
             * @returns {Function}
             */
            getVisibleFunc(): Function;

            /**
             * 获取拓扑组件的布局宽度
             * @returns {number}
             */
            getWidth(): number;

            /**
             * 定义图元立体线框效果
             * @param {Data} data 数据元素
             * @example //示例:
             * g3d.getWireframe(data){
             *     var visible = data.s('wf.visible');
             *     if(visible === true || (visible === 'selected' && this.isSelected(data))){
             *         returns {
             *             color: data.s('wf.color'),
             *             width: data.s('wf.width'),
             *             short: data.s('wf.short'),
             *             mat: data.s('wf.mat')
             *         };
             *     }
             * },
             * @returns {Object}
             */
            getWireframe(data: Data): Object;

            /**
             * 当前滚轮缩放是否按照Center来缩放，true为按照Center缩放，false按照鼠标缩放
             * @returns {boolean}
             */
            getZoomToCenter(): boolean;

            /**
             * 获取 g3d 的最大旋转度数
             * @returns {number}
             */
            getRotateMaxPhi(): number
            /**
             * 获取 g3d 的最小旋转度数
             * @returns {number}
             */
            getRotateMinPhi(): number

            /**
             * 图元点击回调，可重载自定义
             * @param e 
             * @param data 
             * @param part 
             */
            handleClick(e: MouseEvent, data: Data, part: string): void;

            /**
             * 处理数据节点变化，可重载自定义
             * @param event 
             */
            handleDataModelChange(event: any): void;

            /**
             * 处理数据节点属性变化，可重载自定义
             * @param event 
             */
            handleDataModelPropertyChange(event: any): void;

            /**
             * 处理数据属性变化，可重载自定义
             * @param event 
             */
            handleDataPropertyChange(event: any): void;

            /**
             * 处理按下 delete 按键的动作，可重载自定义
             * @param event 
             */
            handleDelete(event: any): void;

            /**
             * 图元双击回调，可重载自定义
             * @param e 
             * @param data 
             * @param part 
             */
            handleDoubleClick(e: MouseEvent, data: Data, part: string): void;

            /**
             * 处理层次结构更改，可重载自定义
             * @param event 
             */
            handleHierarchyChange(event: any): void;

            /**
             * 案件键盘事件，可重载自定义
             * @param event 
             */
            handleKeyDown(event: KeyboardEvent): void;

            /**
             * 处理 touch 设备上的双指操作交互，可重载自定义
             * @param event 
             */
            handlePinch(event: TouchEvent): void;

            /**
             * 处理鼠标滚轮操作交互，可重载自定义
             * @param event 
             */
            handleScroll(event: MouseEvent, delta?: number): void;

            /**
             * 处理选中变化事件
             * @param event 
             */
            handleSelectionChange(event: any): void;

            /**
             * 隐藏调试面板
             */
            hideDebugTip(): void;

            /**
             * 处理 wsda 交互
             */
            handleTick(): void;

            /**
             * 计算鼠标射线与节点的交点,
             * @param event 鼠标事件或屏幕坐标点
             * @param data 被检测的节点
             * @returns 返回 \{local, normal, part, uv, world, worldNormal \} 这样的对象，其中 local 是相对坐标，normal 是相对法线，part 是当前位置所在部分，uv 是当前位置的贴图 uv 信息，world 是世界坐标，worldNormal 是世界法线
             */
            intersectObject(event: any, data: Data): Object;


            /**
             * 返回 Nodes 中的第一个撞击到的 Node 位置
             * @param pointOrEventOrRay 
             * @param Objects 
             * @param filter 
             */
            intersectObjects(pointOrEventOrRay: any, nodes: Node[], filter?: Function): Object;

            /**
             * 判断坐标点是否在视线范围内
             * @param {p3} 坐标点
             */
            inViewSpace(p3: [x: number, y: number, z: number]): boolean;

            /**
             * 无效拓扑，并调用延时刷新
             * @param {number} delay 延迟刷新的间隔事件(单位:ms)
             */
            invalidate(delay?: number): void;

            /**
             * 无效拓扑中的所有图元
             */
            invalidateAll(): void;

            /**
             * 无效拓扑中的图元
             * @param {Data} data 要无效的图元
             */
            invalidateData(data: Data): void;

            /**
             * 无效选中模型中的图元
             */
            invalidateSelection(): void;

            /**
             * 无效批量
             * @param name 
             */
            invalidateBatch(name: string): void;

            /**
             * 无效线框
             * @param data 
             */
            invalidateCachedGeometry(data: Data): void;

            /**
             * 无效贴图
             * @param data 
             * @param force 决定是否强行做 data iv 操作，考虑兼容性该值默认 true
             */
            invalidateCachedTexture(data: Data, force?: boolean): void;

            /**
             * 无效灯光
             * @param data 
             */
            invalidateLight(data: Data): void;

            /**
             * 无效环境光
             * @param data 
             */
            invalidateEnvmap(data: Data): void;

            /**
             * 废弃方法，请使用 invalidateCachedTexture
             * @deprecated
             * @param data 
             */
            invalidateShape3dCachedImage(data: Data): void;

            /**
             * 无效透射材质属性
             * @since 7.7.0
             * @param data 
             */
            invalidateTransmissionObjects(data: Data, obj: Object): void;

            /**
             * 无效 Shape3d 的属性
             * @param {Data} data 节点
             * @param {string} name 属性
             */
            invalidateShape3dAttribute(data: Data, name: string): void;

            /**
             * 
             * @param attr 
             */
            invalidateMeshAttribute(attr: string): void;

            /**
             * 批量染色是否启用
             * @returns {boolean}
             */
            isBatchBlendDisabled(): boolean;

            /**
             * 批量亮度是否启用
             * @returns {boolean}
             */
            isBatchBrightnessDisabled(): boolean;

            /**
             * 批量颜色是否启用
             * @returns {boolean}
             */
            isBatchColorDisabled(): boolean;

            /**
             * 批量同质是否启用
             * @returns {boolean}
             */
            isBatchInstancedDisabled(): boolean;

            /**
             * 获取 block 可被选中
             * @returns {boolean}
             */
            isBlockSelectable(): boolean;

            /**
             * 虚线是否禁用
             * @returns {boolean}
             */
            isDashDisabled(): boolean;

            /**
             * 调试面板是否显示
             * @returns {boolean}
             */
            isDebugTipShowing(): boolean;

            /**
             * 获取当前 EditHelper 是否关闭
             * @returns {boolean}
             */
            isEditHelperDisabled(): boolean;

            /**
             * 雾化功能是否禁用
             * @returns {boolean}
             */
            isFogDisabled(): boolean;

            /**
             *  头灯是否禁用
             * @returns {boolean}
             */
            isHeadlightDisabled(): boolean;

            /**
             * 设置是否禁用头灯
             * @param disable 
             */
            setHeadlightDisabled(disable: boolean): void;

            /**
             * 判断节点是否可交互，默认由 style 中的 interactive 决定，可重载自定义，如禁用所有交互 gv.isInteractive = () => false;
             * @returns {boolean}
             */
            isInteractive(data: Data): boolean;

            /*
             * 选中图元时，是否自动平移拓扑以确保该图元出现在可见区域内
             * @returns {boolean}
             */
            isAutoMakeVisible(): boolean;

            /**
             * 是否显示中心点轴线
             * @returns {boolean}
             */
            isCenterAxisVisible(): boolean;


            /**
             * 组件是否处于不可用状态，处于此状态时不能进行任何操作并且会遮挡一层蒙板
             * @returns {boolean}
             */
            isDisabled(): boolean;

            /**
             * 判断图元是否可被编辑
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isEditable(data: Data): boolean;

            /**
             * 是否是第一人称模式
             * @returns {boolean}
             */
            isFirstPersonMode(): boolean;

            /**
             * 是否显示网格
             * @returns {boolean}
             */
            isGridVisible(): boolean;

            /**
             * 判断图元是否可移动
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isMovable(data: Data): boolean;

            /**
             * 判断图元label是否可见，默认当拓扑缩放值大于0.15时可见
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isLabelVisible(data: Data): boolean;

            /**
             * 判断图元note是否可见，默认当拓扑缩放值大于0.15时可见
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isNoteVisible(data: Data): boolean;

            /**
             * 是否使用鼠标漫游，默认为true, 如果改为false, 则鼠标左键右键都不支持前进后退的操作功能，
             * 但左键可拖拽编辑图元，右键可改变视角方向，采用这样的方式一般会结合键盘w|s|a|d按键进行漫游操作
             * @returns {boolean}
             */
            isMouseRoamable(): boolean;


            /**
             * 是否显示坐标原点[0,0,0]轴线
             * @returns {boolean} 是否显示
             */
            isOriginAxisVisible(): boolean;

            /**
             * 是否使用正交投影
             * @returns {boolean} 是否使用
             */
            isOrtho(): boolean;

            /**
             * 是否开启 OIT （OIT: 用于正确解决多物体互相遮挡的正确透明绘制问题）
             * @since 7.7.0
             * @returns {boolean} 是否开启
             */
            isOITEnabled(): boolean;

            /**
             * 是否允许平移操作
             * @returns {boolean} 是否允许
             */
            isPannable(): boolean;

            /**
             * 是否允许框选操作
             * @returns {boolean} 是否允许
             */
            isRectSelectable(): boolean;

            /**
             * 是否允许正交重叠
             * @param data 
             * @returns {boolean} 是否允许
             */
            isRectOverlapping(data: Data): boolean;

            /**
             * 判断是否允许通过空格将拓扑复位
             * @returns {boolean}
             */
            isResettable(): boolean;

            /**
             * 是否可旋转
             * @returns {boolean}
             */
            isRotatable(): boolean;

            /**
             * 获取旋转步进
             * @returns {number}
             */
            getRotateStep(): number;


            /**
             * 判断图元是否可编辑旋转
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isRotationEditable(data: Data): boolean;

            /**
             * 判断图元是否可被选中
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isSelectable(data: Data): boolean;

            /**
             * 判断图元是否被选中
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isSelected(data: Data): boolean;

            /**
             * 根据id判断图元是否被选中
             * @param {string|number} id 图元id
             * @returns {boolean}
             */
            isSelectedById(id: string | number): boolean;

            /**
             * 当前拓扑是否共享选中模型
             * @returns {boolean}
             */
            isSelectionModelShared(): boolean;

            /**
             * 图元是否可编辑大小
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isSizeEditable(data: Data): boolean;

            /**
             * 是否开启透明排序
             * @returns {boolean}
             */
            isSortable(): boolean;

            /**
             * 是否开启 UV 裁切使能
             * @returns {boolean}
             */
            isUvClipEnabled(): boolean;

            /**
            * 返回提示功能是否可用
            * @returns {boolean}
            */
            isToolTipEnabled(): boolean;

            /**
             * 判断图元是否开启透明遮罩（不可见但依然可交互）
             * @param data 
             * @returns {boolean}
             */
            isTransparentMask(data: Data): boolean;

            /**
             * 是否允许透射材质，默认为true
             * @returns {boolean}
             */
            isTransmissionEnabled(): boolean;

            /**
             * 传入HTML事件对象，将事件坐标转换为拓扑中的逻辑坐标，{@link graph3d.Graph3dView#getLogicalPoint getLogicalPoint}的缩写
             * @param pointOrEvent 
             * @returns {Point3d}
             */
            lp(pointOrEvent: UIEvent): Point3d;

            /**
             * 判断图元是否可见(
             * @param {Data} data 图元
             * @returns {boolean}
             */
            isVisible(data: Data): boolean;

            /**
             * 是否可进退
             * @returns {boolean}
             */
            isWalkable(): boolean;

            /**
             * 是否使用 WebGL2
             * @returns boolean
             */
            isWebGL2(): boolean;

            /**
             * 是否可缩放
             * @returns {boolean}
             */
            isZoomable(): boolean;


            /**
             * 无效拓扑，并调用延时刷新，{@link graph3d.Graph3dView#invalidate invalidate}的缩写
             * @param {number} delay 延迟刷新的间隔事件(单位:ms)
             */
            iv(delay?: number): void;

            /**
            * 执行布局
            * @param x x轴坐标
            * @param y y轴坐标
            * @param width 区域宽度 
            * @param height 区域高度
            */
            layout(x: number, y: number, width: number, height: number): void;

            /**
             * 平移拓扑以确保该图元在可见区域内
             * @param {Data} data 图元
             */
            makeVisible(data: Data): void;

            /**
             * 增加交互事件监听器，{@link graph3d.Graph3dView#addInteractorListener addInteractorListener}的缩写
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
             * @example //示例：
             * graph3dView.mi(function(event) {
             * 		//event格式：
             * 		{
             * 			kind: 'clickData',//事件类型
             * 			data: data,//事件相关的数据元素
             * 			part: "part",//事件的区域,icon、label等
             * 			event: e//html原生事件
             * 		}
             * });
             */
            mi(listener: Function, scope?: Object, ahead?: boolean): void;

            /**
             * 移动选中模型中图元的位置
             * @param {number} dx x轴方向移动值
             * @param {number} dy y轴方向移动值
             * @param {number} dz z轴方向移动值
             */
            moveSelection(dx: number, dy: number, dz: number): void;

            /**
             * 增加自身属性变化事件监听器，{@link graph3d.Graph3dView#addPropertyChangeListener addPropertyChangeListener}的缩写
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             * @param {boolean} [ahead] 是否将当前监听器插入到监听器列表开头
             */
            mp(listener: Function, scope?: Object, ahead?: boolean): void;

            /**
             * 自动布局动画结束后时回调，可重载做后续处理
             */
            onAutoLayoutEnded(): void;

            /**
             * 单击拓扑背景时回调，可重载做后续处理
             * @param {Event} event 事件对象
             */
            onBackgroundClicked(event: Object): void;

            /**
             * 双击拓扑背景时回调，默认调用upSubGraph()进入上一层子网，可重载改变默认逻辑或做后续处理
             * @param {Event} event 事件对象
             */
            onBackgroundDoubleClicked(event: Object): void;

            /**
             * 双击 csgBox 模型时回调，可重载改变默认逻辑或做后续处理
             * @param csgBox csgBox 模型
             * @param event 事件对象
             * @param part 
             */
            onCSGBoxDoubleClicked(csgBox: CSGBox, event: Object, part?: string): void;

            /**
             * 双击 DoorWindow 模型时回调，可重载改变默认逻辑或做后续处理
             * @param csgBox DoorWindow 模型
             * @param event 事件对象
             * @param part 
             */
            onDoorWindowDoubleClicked(csgBox: CSGBox, event: Object, part?: string): void;

            /**
             * 属性变化回调函数，可重载做后续处理
             * @param {Object} event 属性变化事件
             * @example //event格式：
             * {
             * 	   property: 'name',//发生变化的属性
             * 	   oldValue: 'oldValue',//旧值
             * 	   newValue: 'newValue',''新值
             * 	   data: data//发生变化的data
             * }
             *
             */
            onPropertyChanged(event: any): void;

            /**
             * 选择模型共享变化时回调
             */
            onSelectionModelSharedChanged(): void;

            /**
             * 图元被点击时回调，可重载做后续处理
             * @param {Data} data 被点击的图元
             * @param {Event} e 事件对象
             * @param {Object} part 区域
             */
            onDataClicked(data: Data, e: Object, part: Object): void;

            /**
             * 图元被双击时回调，可重载做后续处理
             * @param {Data} data 双击的图元
             * @param {Event} e 事件对象
             * @param {Object} part 区域
             */
            onDataDoubleClicked(data: Data, e: Object, part: Object): void;

            /**
             * 连线图元被双击时回调，默认调用edge.toggle()，可重载改变默认逻辑或做后续处理
             * @param {Edge} edge 连线
             * @param {Event} e 事件对象
             * @param {Object} part 区域
             */
            onEdgeDoubleClicked(edge: Edge, e: Object, part: Object): void;

            /**
             * 组类型图元被双击时回调，默认实现调用group.toggle()，可重载改变默认逻辑或做后续处理
             * @param {Group} group Group对象
             * @param {Event} e 事件对象
             * @param {Object} part 区域
             */
            onGroupDoubleClicked(group: Group, e: Object, part: Object): void;

            /**
             * 移动图元位置结束时回调，可重载做后续处理
             */
            onMoveEnded(): void;

            /**
             * 手抓图平移拓扑图结束时回调，可重载做后续处理
             */
            onPanEnded(): void;

            /**
             * 触屏进行双指缩放结束时回调，可重载做后续处理
             */
            onPinchEnded(): void;

            /**
             * 框选结束时回调，可重载做后续处理
             */
            onRectSelectEnded(): void;

            /**
             * 旋转结束时回调，可重载做后续处理
             */
            onRotateEnded(): void;

            /**
             * 选中变化时回调，默认实现会使得该选中图元出现在拓扑图上的可见范围
             * @param {Event} event 选中变化事件对象
             */
            onSelectionChanged(event: Object): void;

            /**
             * 子网图元被双击时回调，默认实现进入子网
             * @param {SubGraph} subGraph 子网对象
             * @param {Event} event 事件对象
             * @param {Object} part 区域
             */
            onSubGraphDoubleClicked(subGraph: SubGraph, event: Object, part: Object): void;

            /**
             * 进退操作结束时回调，可重载做后续处理
             * @param {SubGraph} subGraph 子网对象
             * @param {Event} event 事件对象
             */
            onWalkEnded(): void;

            /**
             * 缩放动画结束时回调
             */
            onZoomEnded(): void;

            /**
             * 上下左右四个方向的平移，本质为eye和center同时做四个方向的相同偏移量，
             * dx左右偏移参数，dy上下偏移参数，dx和dy一般代表屏幕移动像素，
             * Graph3dView自动会换算成合理的3D空间逻辑坐标偏移量。<br>
             * firstPersonMode参数为空时则默认采用Graph3dView#isFirstPersonMode()当前值，
             * 如果为第一人称模式调用pan操作，该函数会考虑Graph3dView#getBoundaries()边界限制。
             * @param  dx x轴方向的偏移量
             * @param   dy y轴方向的偏移量
             * @param  anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             * @param  firstPersonMode 是否第一人称模式
             */
            pan(dx: number, dy: number, anim?: boolean | AnimOption, firstPersonMode?: boolean): void;

            /**
             * 判断节点是否可交互时是否阻止默认场景交互行为
             * @param data 
             * @returns {boolean}
             */
            preventDefaultWhenInteractive(data: Data): boolean;

            /**
             * 将 Env 转化为立方体
             * @param width 
             * @param height 
             * @param side 
             * @param textureWidth 
             */
            renderEnvToCube(width: number, height: number, side: string, textureWidth: number): void;

            /**
             * 重绘拓扑
             */
            redraw(): void;

            /**
             * 删除交互事件监听器
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             */
            removeInteractorListener(listener: Function, scope?: Object): void;

            /**
             * 删除自身属性变化事件监听器
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             */
            removePropertyChangeListener(listener: Function, scope?: Object): void;

            /**
             * 删除所有选中的图元
             */
            removeSelection(): void;

            /**
             * 删除视图事件监听器
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             */
            removeViewListener(listener: Function, scope?: Object): void;

            /**
             * 复位函数，调用该函数将eye、center和up三个变量设置为Default上对应的 graph3dViewCenter、graph3dViewEye和graph3dViewUp初始默认值。
             */
            reset(): void;

            /**
             * 上下左右四个方位旋转一定角度
             * @param  leftRight 水平旋转弧度
             * @param  upDown 垂直旋转弧度
             * @param anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             * @param firstPersonMode 是否第一人称模式，为空时则采用Graph3dView#isFirstPersonMode()，该参数将影响旋转移动的参照标准，为默认非第一人称模式时， 旋转是以center为中心进行旋转，也就是围绕中心物体旋转，当为第一人称时旋转以eye为中心进行旋转，也就是旋转眼睛朝向方向。
             */
            rotate(leftRight: number, upDown: number, anim?: boolean | AnimOption, firstPersonMode?: boolean): void;

            /**
             * 选中拓扑中所有图元
             */
            selectAll(): void;

            /**
            * 返回数据模型的序列化内容
            * @param space 缩进间隔
            * @returns {string}
            */
            serialize(space?: number): string;

            /**
             * 设置截头锥体的宽高比，该参数默认自动根据屏幕的宽高比决定，一般不需要设置。
             * @param {number} v
             */
            setAspect(v: number): void;

            /**
             * 设置当选中图元时，是否自动平移拓扑以确保该图元出现在可见区域内
             * @param {boolean} v
             */
            setAutoMakeVisible(v: boolean): void;

            /**
             * 设置x轴线颜色
             * @param {color} color
             */
            setAxisXColor(color: string): void;

            /**
             * 设置y轴线颜色
             * @param {color} color
             */
            setAxisYColor(color: string): void;

            /**
             * 设置z轴线颜色
             * @param {color} color
             */
            setAxisZColor(color: string): void;

            /**
             * 设置批量染色是否禁用
             * @param disabled 
             */
            setBatchBlendDisabled(disabled: boolean): void;

            /**
             * 设置批量亮度是否禁用
             * @param disabled 
             */
            setBatchBrightnessDisabled(disabled: boolean): void;

            /**
             * 设置批量颜色是否禁用
             * @param disabled 
             */
            setBatchColorDisabled(disabled: boolean): void;

            /**
             * 根据批量名称设置批量数据信息
             * @param name 批量名称
             * @param info 批量信息
             * @example
             * g3d.setBatchInfo('firstBatch', {
                    color: 'red',
                    brightness: true,
                    blend: true,
                    alphaTest: 0.4,
                });
             */
            setBatchInfoMap(name: string, info: Object): void;

            /**
             * 设置 3D 中空的 Buffer 垃圾回收释放间隔
             * @param interval 间隔时间
             */
            setBufferGCInterval(interval: number): void;

            /**
             * 设置虚线是否禁用
             * @param disabled 
             */
            setDashDisabled(disabled: boolean): void;

            /**
             * 设置设备像素比
             * @param {number} ratio 像素比
             */
            setDevicePixelRatio(ratio: number): void;

            /**
             * 设置 block 是否可选中
             * @param {boolean} disabled 
             */
            setBlockSelectable(disabled: boolean): void;

            /**
             * 设置 EditHelper 是否禁用
             * @param {boolean} disabled
             */
            setEditHelperDisabled(disabled: boolean): void;

            /**
            * 设置视图聚焦
            */
            setFocus(event?: UIEvent): void;

            /**
             * 设置雾化是否禁用
             * @param {boolean} disabled
             */
            setFogDisabled(disabled: boolean): void;

            /**
             * 设置雾化模式，可设置为线性linear、标准exp2两种模式
             * @param mode 
             */
            setFogMode(mode: 'linear' | 'exp2'): void;

            /**
             * 设置雾化颜色，默认值为：white
             * @param color 
             */
            setFogColor(color: string): void;

            /**
             * 设置雾化远端距离
             * @param {number} far 远端距离
             */
            setFogFar(far: number): void;

            /**
             * 设置雾化强度，默认值为：0.0005
             * @param {number} density 雾化强度 
             */
            setFogDensity(density: number): void;

            /**
             * 设置雾化近端距离
             * @param {number} near 近端距离
             */
            setFogNear(near: number): void;

            /**
             * 设置头灯环境光比例，默认为0.7，即无论灯的角度，头灯都会贡献70%的环境光，剩下30%根据灯的角度决定强弱
             * @param {number} AmbientIntensity 头灯环境光比例 
             */
            setHeadlightAmbientIntensity(AmbientIntensity: number): void;

            /**
             * 设置头灯的颜色
             * @param {string} color
             */
            setHeadlightColor(color: string): void;

            /**
             * 设置头灯强度，默认为1，大于1增强，小于1减弱
             * @param {number} intensity
             */
            setHeadlightIntensity(intensity: number): void;

            /**
             * 设置头灯影响范围，默认为0代表可照射到无穷远处，如果设置了值则光照射效果随物体远离光影而衰减
             * @param {number} range
             */
            setHeadlightRange(range: number): void;

            /**
             * 设置头灯方向，跟随相机: camera，跟随阴影方向：shadow，任意方向：某一个点例如[0, -1, 0]。默认跟随相机 camera
             * @param {string|Array} direction
             */
            setHeadlightDirection(direction: string | Array<number>): void;

            /**
             * 设置头灯材质系数，默认值为 0.5
             * @since 7.7.0
             * @param ratio 
             */
            setHeadlightRatioForPhysicalMaterial(ratio: number): void;

            /**
             * 将头灯设置到某个灯光组中
             * @param {string} 灯光组
             */
            setHeadlightGroup(group: string): void;

            /**
             * 设置当前高亮的颜色，默认为rgba(190, 210, 250, 1)
             */
            setHighlightColor(color: string): void;

            /**
             * 设置当前高亮的模式，默认为style。包括：disabled关闭高亮，selected选中高亮，hover悬浮高亮，style风格设置高亮
             */
            setHighlightMode(mode: string): void;

            /**
             * 设置高亮类型 hard: 硬， soft 软
             * @param type 
             */
            setHighlightType(type: 'hard' | 'soft'): void;

            /**
             * 设置当前高亮的线宽，默认为0.8
             */
            setHighlightWidth(width: number): void;

            /**
             * 设置高亮边缘模糊，默认为0.8
             * @param glow 
             */
            setHighlightGlow(glow: number): void;

            /**
             * 设置高亮强度，默认是 2
             * @param strength 
             */
            setHighlightStrength(strength: number): void;

            /**
             * 设置悬停触发延迟事件
             * @param delay 
             */
            setHoverDelay(delay: number): void;

            /**
             * 设置正交相机的 Zoom
             * @param increment 
             * @param anim 
             */
            setOrthoZoom(increment: number, anim?: boolean | AnimOption): void;

            /**
             * 设置 OIT 的 render pass 数量
             * @since 7.7.0
             * @param {number} count
             */
            setOITPassCount(count: number): void;

            /**
             * 设置 Picker 的精度
             * @param pickerResolution 
             */
            setPickerResolution(pickerResolution: number): void;

            /**
             * 设置后处理模块的属性值
             * @param module 
             * @param name 
             * @param value 
             */
            setPostProcessingValue(module: string, name: string, value: any): void;

            /**
             * 设置选择过滤器函数
             * @param {Function} func 过滤器函数
             */
            setSelectableFunc(func: Function): void;

            /**
             * 设置天空球节点
             * @param skyBox 
             */
            setSkyBox(skyBox: Data): void;

            /**
             * 设置贴图信息
             * @param name 名称
             * @param data 节点
             * @param part 
             * @returns {any}
             */
            setTexture(name: string, data: Data, part: string): any;

            /**
             * 获取色调映射，默认为：undefined。有4种类型：线性(linear)，reinhard，cineon，aces
             * @since 7.7.0
             * @param {string|undefined} tone
             */
            setToneMapping(tone?: string | undefined): void;

            /**
             * 设置色调映射曝光度
             * @since 7.7.0
             * @param {number} exposure
             */
            setToneMappingExposure(exposure?: number): void;

            /**
             * 设置提示是否可用
             * @param enable 
             */
            setToolTipEnabled(enable: boolean): void;

            /**
             * 设置是否开启透射材质
             * @param enable 
             */
            setTransmissionEnabled(enable: boolean): void;

            /**
             * 设置是否开启 UV 裁切使能
             * @param enable 
             */
            setUvClipEnabled(enable: boolean): void;

            /**
             * 设置视图端口
             * @param gl 画笔对象
             * @param x 
             * @param y 
             * @param width 
             * @param height 
             */
            setViewport(gl: any, x: number, y: number, width: number, height: number): void;

            /**
             * 设置当前滚轮缩放是否按照Center来缩放，true为按照Center缩放，false按照鼠标缩放
             * @param zoomToCenter 
             */
            setZoomToCenter(zoomToCenter: boolean): void;

            /**
             * 移动场景相机中心点位置
             * @param {Array} eye 相机位置坐标
             * @param {Array} center 中心点位置坐标
             * @param {boolean|Object} anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             * @returns {AnimInstance}
             */
            moveCamera(eye: Array<number>, center: Array<number>, anim?: boolean | AnimOption): AnimInstance;

            /**
             * 相机看向具体的节点或者节点列表
             * @param {ht.Node | Array | null} [target] 数据模型
             * @param {Object} [options] 可选属性,属性包括有：
             * animation：默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             * center：默认undefined，新的场景center点，形如 [0,0,0]（空的话，target为一个则看向node中心，target为列表则看向根据节点列表计算出来的中心）
             * direction：默认undefined，眼睛处于目标的方向（相对目标，受到目标自身旋转影响），例如[0,1,5]在目标正面的斜向上
             * worldDirection ：默认undefined，眼睛处于目标的方向（相对场景，不受目标旋转影响），例如[0,1,5]在目标所在位置的斜向上
             * distance ：默认undefined（未定义的话则使用下面的ratio模式计算距离），浮点类型，表示眼睛跟中心的固定距离
             * ratio：默认0.8，浮点类型，表示眼睛跟中心的距离动态计算（例如 0.8 表示眼睛在上述方向上动态计算距离以将目标包围盒的8个角全部适配到屏幕80%范围内）
             * @returns {any}
             */
            flyTo(target?: Data | Array<Data>, options?: FlyToOption): any;

            /**
             * 设置碰撞边界
             * @param {Array} boundaries 边界数组
             * @example //示例：
             * g3d.setBoundaries([
             *   [
             *       p0.x, p0.y,
             *       p1.x, p1.y,
             *       p2.x, p2.y,
             *       p3.x, p3.y
             *   ],
             *   [
             *       p4.x, p4.y,
             *       p5.x, p5.y,
             *       p6.x, p6.y
             *   ]
             * ]);
             */
            setBoundaries(boundaries: Array<Array<number>>): void;

            /**
             * 是否禁用批量同质
             * @param disabled 
             */
            setBatchInstancedDisabled(disabled: boolean): void;

            /**
             * 设置中心点
             * @param {Array} center 中心点坐标，格式：[x, y, z]
             */
            setCenter(center: Array<number>): void;

            /**
             * 设置是否显示中心点轴线
             * @param {boolean} v
             */
            setCenterAxisVisible(v: boolean): void;

            /**
             * 设置当前子网
             * @param {SubGraph} subGraph 子网对象
             */
            setCurrentSubGraph(subGraph: SubGraph): void;

            /**
             * 设置绑定的数据模型
             * @returns {DataModel} 数据模型
             */
            setDataModel(dataModel: DataModel): void;

            /**
             * 设置组件是否处于不可用状态，处于不可用状态时不能进行任何操作并且会遮挡一层蒙板
             * @param {boolean} value 是否禁用组件
             * @param {string} [iconUrl] 蒙板上显示的icon的路径
             */
            setDisabled(value: boolean, iconUrl?: string): void;

            /**
             * 设置拓扑中的图元是否可编辑
             * @param {boolean} editable
             */
            setEditable(editable: boolean): void;

            /**
             * 设置编辑过滤器函数
             * @param {Function} func 过滤器函数
             */
            setEditableFunc(func: Function): void;

            /**
             * 设置大小编辑控制条的颜色
             * @param {color} color
             */
            setEditSizeColor(color: string): void;

            /**
             * 设置眼睛（或Camera）所在位置，默认值为[0, 300, 1000]
             * @param {Array} eye 眼睛位置坐标，格式[x, y, z]
             */
            setEye(eye: Array<number>): void;

            /**
             * 设置远端截面位置，默认值为10000
             * @param {number} far
             */
            setFar(far: number): void;

            /**
             * 设置第一人称模式
             * @param {boolean} mode
             */
            setFirstPersonMode(mode: boolean): void;

            /**
             * 设置流光染色模式。模式有：叠加RGB(addRGB)；叠加RGBA(addRGBA)；覆盖A(overrideA)；覆盖RGB(overrideRGB)；覆盖RGBA(overrideRGBA)；相乘RGB(multiplyRGB)；相乘RGBA(multiplyRGBA) 。默认为: addRGB
             * @param mode 模式
             */
            setFlowBlendMode(mode: string): void;

            /**
             * 设置垂直方向的视觉张角弧度，默认值为Math.PI/4
             * @param {number} fovy
             */
            setFovy(fovy: number): void;

            /**
             * 设置网格线颜色
             * @param {color} color
             */
            setGridColor(color: string): void;

            /**
             * 设置网格线间距
             * @param {number} gap
             */
            setGridGap(gap: number): void;

            /**
             * 设置网格行列数，默认为40
             * @param {number} size
             */
            setGridSize(size: number): void;

            /**
             * 设置是否显示网格
             * @param {boolean} v
             */
            setGridVisible(v: boolean): void;

            /**
             * 设置布局高度
             * @param {number} height 高度值
             */
            setHeight(height: number): void;

            /**
             * 设置交互器
             * @param {List} interactors 交互器对象集合
             */
            setInteractors(interactors: List | Array<Interactor>): void;

            /**
             * 设置限制交互时的最大仰角
             * @param rotate 角度
             */
            setRotateMaxPhi(rotate: number): void;

            /**
            * 设置限制交互时的最小仰角
            * @param rotate 角度
            */
            setRotateMinPhi(rotate: number): void;

            /**
             * 设置是否使用鼠标漫游，默认为true, 如果改为false, 则鼠标左键右键都不支持前进后退的操作功能，
             * 但左键可拖拽编辑图元，右键可改变视角方向，采用这样的方式一般会结合键盘w|s|a|d按键进行漫游操作
             * @param {boolean} v
             */
            setMouseRoamable(v: boolean): void;

            /**
             * 设置移动过滤器函数
             * @param {Function} func 过滤器函数
             */
            setMovableFunc(func: Function): void;

            /**
             * 设置移动漫游步进
             * @param {number} v
             */
            setMoveStep(v: number): void;

            /**
             * 设置近端截面位置，默认值为10
             * @param {number} v
             */
            setNear(v: number): void;

            /**
             * 设置是否显示坐标原点[0,0,0]轴线
             * @param {boolean} v
             */
            setOriginAxisVisible(v: boolean): void;

            /**
             * 设置是否使用正交投影
             * @param {boolean} v
             */
            setOrtho(v: boolean): void;

            /**
             * 设置正交投影宽度，默认为2000
             * @param {number} width
             */
            setOrthoWidth(width: number): void;

            /**
             * 设置是否允许平移操作
             * @param {boolean} v 是否可平移
             */
            setPannable(v: boolean): void;

            /**
             * 设置拓扑上是否允许框选操作
             * @param {boolean} v
             */
            setRectSelectable(v: boolean): void;

            /**
             * 设置框选选择框的背景色
             * @param {color} color 颜色值
             */
            setRectSelectBackground(color: string): void;

            /**
             * 设置是否允许通过空格将拓扑复位
             * @param {boolean} v
             */
            setResettable(v: boolean): void;

            /**
             * 设置是否可旋转
             * @param {boolean} v
             */
            setRotatable(v: boolean): void;

            /**
             * 设置旋转步进
             * @param {number} v
             */
            setRotateStep(v: number): void;

            /**
             * 设置图元是否可编辑旋转过滤器
             * @param {Function} func
             */
            setRotationEditableFunc(func: Function): void;

            /**
             * 设置拓扑是否共享选中模型
             * @param {boolean} v
             */
            setSelectionModelShared(v: boolean): void;

            /**
             * 设置大小编辑过滤器
             * @param {Function} func
             */
            setSizeEditableFunc(func: Function): void;

            /**
             * 设置摄像头正上方向，该参数一般较少改动，默认值为[0, 1, 0]
             * @param {Array} up 格式：[x, y, z]
             */
            setUp(up: Array<number>): void;

            /**
             * 设置可见过滤器
             * @param {Function} func 过滤器函数
             */
            setVisibleFunc(func: Function): void;

            /**
             * 设置是否可进退
             * @param {boolean} walkable
             */
            setWalkable(walkable: boolean): void;

            /**
             * 设置布局宽度
             * @param {number} width
             */
            setWidth(width: number): void;

            /**
             * 缩放操作，默认操作模式意味着eye离center的远近变化，如果在Graph3dView#isOrtho()为true的正交投影情况下，缩放意味着改变Graph3dView#setOrthoWidth(width)的可视宽度范围。
             * @param increment 步进的比例，调用zoomIn(anim)和zoomOut(anim)，等同于调用了setZoom(1.3, anim)和setZoom(1/1.3, anim)。
             * @param anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             */
            setZoom(increment: number, anim?: boolean | AnimOption): void;

            /**
             * 设置是否可缩放
             * @param {boolean} v
             */
            setZoomable(v: boolean): void;

            /**
             * 是否开启控制对不透明的物体启用排序功能
             * @since 7.7.0
             * @returns {boolean} boolValue
             */
            setOpaqueSortable(): boolean;

            /**
             * 用于控制是否对不透明的物体也启用排序
             * @since 7.7.0
             * @param {boolean} boolValue
             */
            setOpaqueSortable(boolValue: boolean): void;

            /**
             * 显示调试面板
             */
            showDebugTip(): void;

            /**
             * 获取选中模型，{@link graph3d.Graph3dView#getSelectionModel getSelectionModel}的缩写
             * @returns {SelectionModel}
             */
            sm(): SelectionModel;

            /**
             * 将拓扑导出为canvas
             * @param background 背景色
             * @param width 宽度
             * @param height 高度
             */
            toCanvas(background?: string, width?: number, height?: number): HTMLCanvasElement;

            /**
             * 将拓扑导出为base64格式字符串
             * @param background 背景色
             * @param type 图片格式，默认 image/png
             */
            toDataURL(background?: string, type?: string): string;

            /**
             * 将序列化数据转化成JSON格式对象
             * @returns {Object}
             */
            toJSON(): Object;

            /**
             * 传入三维场景中的逻辑坐标，将逻辑坐标转换为屏幕坐标
             * @param p3 三维坐标数组，格式为[x, y, z]
             * @returns 屏幕坐标，格式为 \{ x:x,y:y,z:z \}，z为深度，一般可忽略
             */
            toViewPosition(p3: number[]): Point;

            /**
             * 删除交互事件监听器，{@link graph3d.Graph3dView#removeInteractorListener removeInteractorListener}的缩写
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             */
            umi(listener: Function, scope?: Object): void;

            /**
             * 删除自身属性变化事件监听器，{@link graph3d.Graph3dView#removePropertyChangeListener removePropertyChangeListener}的缩写
             * @param {Function} listener 监听器函数
             * @param {Object} [scope] 监听器函数域
             */
            ump(listener: Function, scope?: Object): void;

            /**
             * 立刻刷新拓扑
             */
            validate(): void;

            /**
             * 同时改变eye和center的位置，也就是eye和center在两点建立的矢量方向上同时移动相同的偏移量。
             * 如果为第一人称模式调用walk操作，该函数会考虑Graph3dView#getBoundaries()边界限制
             * @param step 偏移的矢量长度值
             * @param anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             * @param firstPersonMode  是否是第一人称模式，为空时则采用Graph3dView#isFirstPersonMode()
             */
            walk(step: number, anim?: boolean | AnimOption, firstPersonMode?: boolean): void;

            /**
             * 相当于调用setZoom(1.3, anim)
             * @param anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             */
            zoomIn(anim?: boolean | AnimOption): void;

            /**
             * 相当于调用setZoom(1/1.3, anim)
             * @param anim 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
             */
            zoomOut(anim?: boolean | AnimOption): void;

            /**
             * 
             * @param {MouseEvent | Point} pointOrEvent 逻辑坐标点或交互事件对象(如鼠标事件对象)
             * @param {number} z
             */
            unproject(pointOrEvent: MouseEvent | Point, z: number): void;

            /**
             * 退出当前一级 subGraph 到上一级
             */
            upSubGraph(): void;

            /**
             * 更新 DOM 追加矩阵，如果是对 gv 所在 div 一路上去的所有路径上的 div 设置过 css transform 需要设置
             */
            updateDOMAppendMatrix(): void;

            /**
             * 每帧绘制前调用，可重载
             * @since 7.7.0
             */
            onPreFrame(): void;

            /**
             * 每帧绘制后调用，可重载
             * @since 7.7.0
             */
            onPostFrame(): void;

            /**
             * 场景中逻辑更新前调用
             * @since 7.7.0
             */
            onPreUpdate(): void;

            /**
             * 场景中逻辑更新后调用
             * @since 7.7.0
             */
            onPostUpdate(): void;

            /**
             * 场景渲染前调用
             * @since 7.7.0
             */
            onPreRender(): void;

            /**
             * 场景渲染后调用
             * @since 7.7.0
             */
            onPostRender(): void;

            /**
             * 渲染物体之前调用
             * @param data 
             * @param gl 画笔对象
             */
            onPreRenderData(data: Data, gl: any): void;

            /**
             * 渲染物体之后调用
             * @param data 
             * @param gl 画笔对象
             */
            onPostRenderData(data: Data, gl: any): void;

            /**
             * 是否允许 Shader 并行编译
             * @since 7.7.0
             * @returns {boolean}
             */
            isShaderCompileParallel(): boolean;

            /**
             * 允许 Shader 并行编译
             * @since 7.7.0
             */
            enableShaderCompileParallel(): void;

            /**
             * 禁止 Shader 并行编译
             * @since 7.7.0
             */
            disableShaderCompileParallel(): void;

            /**
             * 一个 Shader 多少帧之后没有被激活会被 GC 垃圾回收掉
             * @since 7.7.0
             * @default 500
             * @param {number} frames 
             */
            setShaderGCInterval(frames: number): void;

            /**
             * 获取当前 Shader 报错日志
             * @since 7.7.0
             */
            getShaderErrorLog(): any;

            /**
             * 将 texture 输出到一张 canvas 上
             * @since 7.7.0
             * @param {string} textureOrName 
             * @param {boolean} isLinearaColorSpace 
             * @param {number} width 
             * @param {number} height 
             */
            textureToCanvas(textureOrName: string | Object, isLinearaColorSpace: boolean, width: number, height: number): HTMLCanvasElement;

            /**
             * 创建 gl texture
             * @since 7.7.0
             * @param textureInfo 
             * @example
             * // 使用举例
                texture = gv.createTexture({
                    data : myDataBuffer, // Float32Array
                    width : width,
                    height : height,
                    type : ht.WebGLConstants.FLOAT,
                    filter : ht.WebGLConstants.NEAREST,
                    clampToEdge : true
                });
             * @returns {Object}
             */
            createTexture(textureInfo: Object): Object;

            /**
             * 当前是否正在绘制 Pick 场景
             * @since 7.7.0
             * @returns {boolean}
             */
            isPicking(): boolean;

            /**
             * 是否正在绘制 Bloom 使用的场景
             * @since 7.7.0
             * @returns {boolean}
             */
            isRenderSceneForBloom(): boolean;

            /**
             * 默认 g3d 捕获到 invalidate 后会统一聚合到下一帧做绘制，特殊情况下应用需要马上绘制则可以使用该方法驱动, glFrame 不传入则使用当前主画布进行绘制。
             */
            drawImmediately(glFrame?: any): void;

            /***************************** ht-gis extend *********************************** */

            /**
             * 同步 dm.a('gisCesiumToken') 到 Cesium Access Token
             *
             * @memberof Graph3dView
             */
            gisSyncCesiumToken(): void;

            /**
             * 设置 Cesium 背景色
             *
             * @param {*} value 'rgb(194,107,107)' or 'rgba(194,107,107,0.3)'
             * @return {*} 
             */
            gisSetBackgroundColor(color): void;

            /**
             * 设置 Cesium 球体颜色
             *
             * @param {*} value 'rgb(194,107,107)' or 'rgba(194,107,107,0.3)'
             * @return {*} 
             */
            gisSetGlobeBaseColor(color): void;

            /**
             * 设置 Cesium 底图滤镜
             *
             * @param {*} value 'rgb(194,107,107)' or 'rgba(194,107,107,0.3)' or '#434323'
             * @return {*} 
             */
            gisSetBaseMapFilter(color): void;

            /**
             * 锁定视角
             *
             */
            gisLockView(): void;

            /**
             * 解锁视角
             *
             */
            gisUnlockView(): void;

            /**
             * 调整视场角避免闪烁
             */
            gisAdjustFrustum(): void;

            /**
             * 加载自定义地形
             *
             * @param {*} source 地形源，如：https://xm.hightopo.net/china14/
             * @param {boolean} [vector=true] 法向量
             * @param {boolean} [water=true] 水面
             * @return {*} 
             */
            gisLoadTerrian(source?: string, vector?: boolean, water?: boolean): void

            /**
             * 加载 Cesium 官方地形
             *
             * @param {boolean} [vector=true] 法向量
             * @param {boolean} [water=true] 水面
             * @return {*} 
             */
            gisLoadCesiumTerrian(vector?: boolean, water?: boolean): void

            /**
             * 移除地形
             *
             */
            gisRemoveTerrian(): void;

            /**
             * 关闭 Cesium 阴影
             *
             */
            gisDisableCesiumShadow(): void;

            /**
             * 开启 Cesium 阴影
             *
             */
            gisEnableCesiumShadow(): void;

            /**
             * 修改 Cesium 日期时间
             *
             * @param {*} value Date类型，时间戳，或者日期字符串 2023/09/08 12:32:32
             * @return {*} 
             */
            gisUpdateCesiumDate(value: string): void;

            /**
             * 设置 Cesium 阴影贴图的分辨率大小
             *
             * @param {*} size 512、1024、2048
             */
            gisSetShadowSize(size: number): void;

            /**
             * 设置 Cesium 阴影颜色深度
             *
             * @param {*} value 0 ~ 1 
             */
            gisSetShadowDarkness(value: number): void;

            /**
             * 启用/关闭 Cesium 软阴影
             *
             * @param {*} bool
             */
            gisSetShadowSoftEnabled(value: boolean): void;
        }

        export class Interactor {
            g3d: Graph3dView;
            gv: Graph3dView;
            /**
             * 拓扑组件上交互器基类，封装了交互的基础功能
             * @param g3d 场景
             */
            constructor(g3d: Graph3dView);
            /**
             * 获取拓扑组件的根层div
             * @returns {HTMLDivElement}
             */
            getView(): HTMLDivElement;
            /**
             * 安装函数
             */
            setUp(): void;
            /**
             * 卸载函数
             */
            tearDown(): void;

            /**
             * 派发交互器事件
             * @param event 
             */
            fi(event: any): void;

            /**
             * 开始拖拽
             * @param event 
             */
            startDragging(event: Event): void;

            /**
             * 获取类声明(构造函数)
             * @returns {Function}
             */
            getClass(): Function;

            /**
             * 获取类全名
             * @returns {string}
             */
            getClassName(): string;

            /**
             * 获取父类声明(构造函数)，继承类时可以用来调用父类构造或函数
             * @returns {Function} 父类声明(构造函数)
             */
            getSuperClass(): Function;

            /**
             * 添加事件监听
             * 交互器遍历自身的 handle_xxx 函数，如果发现 xxx 匹配某种事件类型，会增加相应的事件监听
             * 例如：
             * handle_keydown keydown 事件处理函数
             */
            addListeners(): void;
            /**
             * 移除事件监听
             */
            removeListeners(): void;
        }


        export class DefaultInteractor extends Interactor {
            /**
             * 
             * @param g3d 场景
             */
            constructor(g3d: graph3d.Graph3dView);
        }


        export class MapInteractor extends Interactor {

            /**
             * 地图场景模式交互器
             * 该交互模式下，具体行为如下：                     
             *  鼠标操作：左键 drag 上下移动场景翻转；左键 drag 左右移动围绕中心旋转；滚轮进行走近和远离中心； 右键 pan 抓图，同默认模式不一样的是抓图时不改变相机视角（上下抓        图时相机的仰角）；按住 shift 进行右键 pan 的时候同默认模式，此时相机视角可能发生变化；
             *触屏交互：单指 pan 抓图，抓图时不改变相机视角；双指绕着中心旋转则 rotate 场景；双指拿捏 pinch 方式的缩放；双指同上同下进行视角翻转；三指跟单指一样做 pan 行为，         不同的是抓图时改变相机视角；
             *属性设置：
                panButton，默认 right，表示用哪个键来做 pan 手抓图，改成 left 则切换为左键抓图
                keepHorizon，默认 true，抓图过程是否保持相机视角不变（注意，按 shift 会临时切换这个值为反）
                minPhi，默认 0，相机最小仰角，默认 0 表示正上方
                maxPhi，默认 5/12 Pi,相机最大仰角
             * @param g3d 场景
             * @example //示例:
             * var mapInteractor = new ht.graph3d.MapInteractor(g3d);
             * g3d.setInteractors([ mapInteractor ]);
             * // 修改最大仰角为 2/5 PI，可选项
             * mapInteractor.maxPhi = Math.PI * 2 / 5;
             * // 切换左右键习惯，用左键进行 pan 手抓图
             * mapInteractor.panButton = 'left';
             */
            constructor(g3d: graph3d.Graph3dView);
        }


    }

    /**
     * 工具对象，包含HT默认的配置参数和一些工具函数
     * 不要直接修改这个对象的属性值，如果需要改变HT的默认配置，需要通过全局的htconfig变量名指定，HT系统只在初始化时读取htconfig的配置信息，
     * 因此htconfig必须在引入ht.js包之前初始化好，运行状态时修改htconfig变量不会再起作用，示例代码如下：
     * @example
     * <script>
     *   htconfig = {
     *       Color: {
     *           label: '#000',
     *           highlight: '#1ABC9C',
     *       },
     *       Default: {
     *           toolTipDelay: 100,
     *           toolTipContinual: true
     *       }
     *   };
     * </script>
     * <script src="ht.js"></script>
     */
    namespace Default {
        /**
         * 指定组件基准 CSS 的 ZIndex 值，改值仅在将 HT 与其他第三方组件混合使用时根据需要设置
         * @default undefined
         * @type number
         */
        var baseZIndex: number;

        /**
         * 图片请求的时候跨域标记，默认空字符串等同 anonymous
         * @default anonymous
         * @type string
         */
        var crossOrigin: string;

        /**
         * 判断是否为触屏可 Touch 方式交互，HT系统一般会自动判断，对于极少数HT无法正确识别的系统下，可以通过配置强制指定
         * @type false
         * @type boolean
         */
        var isTouchable: boolean;

        /**
         * 设备像素比，HT 系统自动取至 window.devicePixelRatio，某些特性情况需要为 mobile 应用牺牲精度节省内存时可以强制设置为较小值
         * @default 1.25
         * @type number
         */
        var devicePixelRatio: number;

        /**
         * 组件初次加载时界面宽高值可能会为0，HT会自动尝试等待下次延迟刷新，该参数指定尝试次数，一般无需改动
         * @default 3
         * @type number
         */
        var reinvalidateCount: number;

        /**
         * 进行框选判断时为了避免内存占用过大，HT会根据最大面积限制进行缩放判断，该参数一般无需改动
         * @default 3000
         * @type number
         */
        var hitMaxArea: number;

        /**
         * 决定Data元素被选中时，组件是否自动滚动到Data元素可见位置
         * @default true
         * @type boolean
         */
        var autoMakeVisible: boolean;

        /**
         * 决定组件的滚动条默认是否自动隐藏，true为自动显示和隐藏，false则需要滚动时一直显示不会自动隐藏
         * @default true
         * @type boolean
         */
        var autoHideScrollBar: boolean;

        /**
         * 组件无效时的透明度
         * @default 0.4
         * @type number
         */
        var disabledOpacity: number;

        /**
         * 组件无效时的背景色
         * @default rgba(255,255,255,0.65)
         * @type color
         */
        var disabledBackground: string;

        /**
         * 组件的ToolTip显示的延迟间隔
         * @default 800
         * @type number
         */
        var toolTipDelay: number;

        /**
         * 组件的ToolTip显示的情况下，如果鼠标移动到新的位置时，ToolTip是否实时持续跟进
         * @default false
         * @type boolean
         */
        var toolTipContinual: boolean;

        /**
         * 线条末端线帽的样式，可选值为butt|round|square
         * @default butt
         * @type string
         */
        var lineCap: string;

        /**
         * 当两条线交汇时创建边角的类型，可选参数为：bevel|round|miter
         * @default round
         * @type string
         */
        var lineJoin: string;

        /**
         * 默认图片的渐进色类型
         * @default linear.northeast
         * @type string
         */
        var imageGradient: string;

        /**
         * 连线或多边形等图形的默认虚线样式
         * @default [16, 16]
         * @type Array<number>
         */
        var dashPattern: Array<number>;

        /**
         * 默认动画周期毫秒数
         * @default 200
         * @type number
         */
        var animDuration: number;

        /**
         * 默认动画效果函数
         * @default function (m)\{return m*m\}
         * @type Function
         */
        var animEasing: Function;

        /**
         * 默认文字颜色
         * @default #000
         * @type color
         */
        var labelColor: string;

        /**
         * 选中状态下文字颜色
         * @default #fff
         * @type color
         */
        var labelSelectColor: string;

        /**
         * 默认文字字体
         * @default 12px arial, sans-serif
         * @type font
         */
        var labelFont: string;

        /**
         * 通用组件缩进，例如树组件每一层的缩进
         * @default 20
         * @type number
         */
        var widgetIndent: number;

        /**
         * 通用组件行高，例如表格每行行高
         * @default 20
         * @type number
         */
        var widgetRowHeight: number;

        /**
         * 通用组件抬头高度，例如TabView，TableHeader和Toolbar等的头部高度
         * @default 22
         * @type number
         */
        var widgetHeaderHeight: number;

        /**
         * AccordionView和TabView等组件的Title默认高度
         * @default 24
         * @type number
         */
        var widgetTitleHeight: number;

        /**
         * 滚动条默认颜色
         * @default rgba(0,0,0,0.35)
         * @type color
         */
        var scrollBarColor: string;

        /**
         * 滚动条默认宽度
         * @default 7
         * @type number
         */
        var scrollBarSize: number;

        /**
         * 滚动条默认的隐藏间隔毫秒数
         * @default 1000
         * @type number
         */
        var scrollBarTimeout: number;

        /**
         * 滚动条默认最小长度
         * @default 20
         * @type number
         */
        var scrollBarMinLength: number;

        /**
         * 滚动条起作用区域默认大小
         * @default 16
         * @type number
         */
        var scrollBarInteractiveSize: number;

        /**
         * 默认缩放步进
         * @default 1.3
         * @type number
         */
        var zoomIncrement: number;

        /**
         * 默认滚轮缩放步进
         * @default 1.05
         * @type number
         */
        var scrollZoomIncrement: number;

        /**
         * 默认双指触屏Touch方式缩放步进
         * @default 1.08
         * @type number
         */
        var pinchZoomIncrement: number;

        /**
         * 默认双指触屏Touch方式缩放阈值
         * @default 1
         * @type number
         */
        var pinchZoomThreshold: number;

        /**
         * 默认最大缩放倍数
         * @default 20
         * @type number
         */
        var zoomMax: number;

        /**
         * 默认最小缩放倍数
         * @default 0.01
         * @type number
         */
        var zoomMin: number;

        /**
         * 默认曲线分段微分数
         * @default 12
         * @type number
         */
        var segmentResolution: number;

        /**
         * 默认模型分段微分数
         * @default 24
         * @type number
         */
        var shapeResolution: number;

        /**
         * 默认模型边数
         * @default 24
         * @type number
         */
        var shapeSide: number;

        /**
         * ToolTip的文字颜色
         * @default #000
         * @type color
         */
        var toolTipLabelColor: string;

        /**
         * ToolTip的文字字体
         * @default 12px arial, sans-serif
         * @type string
         */
        var toolTipLabelFont: string;

        /**
         * ToolTip的背景颜色
         * @default #FFFFE0
         * @type color
         */
        var toolTipBackground: string;

        /**
         * ToolTip的阴影颜色
         * @default rgba(0,0,0,0.35)
         * @type color
         */
        var toolTipShadowColor: string;

        /**
         * ToolTip的边框弧度
         * @default 4px
         * @type string
         */
        var toolTipBorderRadius: string;

        /**
         * 矢量组件 comp 嵌套堆栈，矢量组件 comp 可嵌套定义，通过改参数能得到当前嵌套层次信息
         * @default []
         * @type Array
         */
        var compStack: Array<any>;

        /**
         * 此函数返回连线组的代理连线，edges为List类型的Edge对象数组，默认返回edges.get(0)，可重载自定义规则
         * @default null
         * @type Function
         */
        var edgeGroupAgentFunc: Function;

        /**
         * GraphView组件中拖动图元到边缘时会自动滚动，该参数决定开始自动滚动的区域范围，设置为0或负数则代表关闭自动滚动功能
         * @default 16
         * @type number
         */
        var graphViewAutoScrollZone: number;

        /**
         * 决定GraphView组件按空格键是否允许复位，复位调用了GraphView#reset()函数，该函数默认会调用setZoom(1)和setTranslate(0, 0)
         * @default true
         * @type boolean
         */
        var graphViewResettable: boolean;

        /**
         * 决定GraphView组件是否允许手抓图操作
         * @default true
         * @type boolean
         */
        var graphViewPannable: boolean;

        /**
         * 决定GraphView组件是否允许按Ctrl键进行框选操作
         * @default true
         * @type boolean
         */
        var graphViewRectSelectable: boolean;

        /**
         * 决定GraphView组件是否显示滚动条
         * @default true
         * @type boolean
         */
        var graphViewScrollBarVisible: boolean;

        /**
         * GraphView组件框选边框颜色
         * @default #2C3E50
         * @type color
         */
        var graphViewRectSelectBorderColor: string;

        /**
         * GraphView组件框选背景颜色
         * @default rgba(0,0,0,0.35)
         * @type color
         */
        var graphViewRectSelectBackground: string;

        /**
         * GraphView组件编辑点大小
         * @default 7
         * @type number
         */
        var graphViewEditPointSize: number;

        /**
         * GraphView组件编辑点边框颜色
         * @default #2C3E50
         * @type color
         */
        var graphViewEditPointBorderColor: string;

        /**
         * GraphView组件编辑点背景颜色
         * @default #D9D9D9
         * @type color
         */
        var graphViewEditPointBackground: string;

        /**
         * GraphView组件是否允许缩放
         * @default true
         * @type boolean
         */
        var graphViewZoomable: boolean;

        /**
         * Graph3dView组件初始化WebGL上下文参数，一般无需改动
         * @default null
         * @type Object
         */
        var graph3dViewAttributes: Object;

        /**
         * Graph3dView组件是否为第一人称交互方式
         * @default false
         * @type boolean
         */
        var graph3dViewFirstPersonMode: boolean;

        /**
         * Graph3dView组件在第一人称交互方式时，鼠标是否能漫游
         * @default true
         * @type boolean
         */
        var graph3dViewMouseRoamable: boolean;

        /**
         * Graph3dView组件键盘控制移动的步进
         * @default 15
         * @type number
         */
        var graph3dViewMoveStep: number;

        /**
         * Graph3dView组件键盘控制旋转的步进
         * @default 0.05235987755982988
         * @type number
         */
        var graph3dViewRotateStep: number;

        /**
         * Graph3dView组件最大旋转度数
         * @default 3.141592653589793
         * @type number
         */
        var graph3dViewRotateMaxPhi: number;

        /**
         * Graph3dView组件最小旋转度数
         * @default 0
         * @type number
         */
        var graph3dViewRotateMinPhi: number;

        /**
         * Graph3dView组件是否允许按Shift键进行手抓图平移
         * @default true
         * @type boolean
         */
        var graph3dViewPannable: boolean;

        /**
         * Graph3dView组件是否允许进行旋转中心或方位操作
         * @default true
         * @type boolean
         */
        var graph3dViewRotatable: boolean;

        /**
         * Graph3dView组件是否允许前进后退操作
         * @default true
         * @type boolean
         */
        var graph3dViewWalkable: boolean;

        /**
         * Graph3dView组件是否允许按空格键复位，复位调用了Graph3dView#reset()函数，该函数会重置Graph3dView的eye|center|up三个参数
         * @default true
         * @type boolean
         */
        var graph3dViewResettable: boolean;

        /**
         * Graph3dView组件是否允许缩放
         * @default true
         * @type boolean
         */
        var graph3dViewZoomable: boolean;

        /**
         * Graph3dView组件是否允许透明排序
         * @default false
         * @type boolean
         */
        var graph3dViewSortable: boolean;

        /**
         * Graph3dView组件是否允许框选
         * @default true
         * @type boolean
         */
        var graph3dViewRectSelectable: boolean;

        /**
         * Graph3dView组件是否允许选中 block 组合
         * @default true
         * @type boolean
         */
        var graph3dViewBlockSelectable: boolean;

        /**
         * Graph3dView组件框选背景
         * @default rgba(0,0,0,0.35)
         * @type color
         */
        var graph3dViewRectSelectBackground: string;

        /**
         * Graph3dView组件是否允许显示xz面网格
         * @default false
         * @type boolean
         */
        var graph3dViewGridVisible: boolean;

        /**
         * Graph3dView组件显示xz面的网格行列数
         * @default 50
         * @type number
         */
        var graph3dViewGridSize: number;

        /**
         * Graph3dView组件显示xz面的网格行列间距
         * @default 50
         * @type number
         */
        var graph3dViewGridGap: number;

        /**
         * Graph3dView组件显示xz面的网格线颜色
         * @default [0.4,0.75,0.85,1]
         * @type color
         */
        var graph3dViewGridColor: string;

        /**
         * Graph3dView组件原点x|y|z三个轴线是否可见
         * @default false
         * @type boolean
         */
        var graph3dViewOriginAxisVisible: boolean;

        /**
         * Graph3dView组件屏幕中心点x|y|z三个轴线是否可见
         * @default false
         * @type boolean
         */
        var graph3dViewCenterAxisVisible: boolean;

        /**
         * Graph3dView组件显示x轴线颜色
         * @default [1,0,0,1]
         * @type color
         */
        var graph3dViewAxisXColor: string;

        /**
         * Graph3dView组件显示y轴线颜色
         * @default [0,1,0,1]
         * @type color
         */
        var graph3dViewAxisYColor: string;

        /**
         * Graph3dView组件显示z轴线颜色
         * @default [0,0,1,1]
         * @type color
         */
        var graph3dViewAxisZColor: string;

        /**
         * Graph3dView组件在编辑状态图元拉伸标识颜色
         * @default [1,1,0,1]
         * @type color
         */
        var graph3dViewEditSizeColor: string;

        /**
         * Graph3dView组件是否显示为正交投影方式
         * @default false
         * @type boolean
         */
        var graph3dViewOrtho: boolean;

        /**
         * Graph3dView组件正交投影方式下屏幕宽度内显示的逻辑宽度值
         * @default 2000
         * @type number
         */
        var graph3dViewOrthoWidth: number;

        /**
         * Graph3dView组件在透视投影方式下的y轴张角弧度（Field of view）
         * @default 0.7853981633974483
         * @type number
         */
        var graph3dViewFovy: number;

        /**
         * Graph3dView组件投影呈现内容的最近距离，该值在可接受的范围内尽量设置较大值有利于呈现精度
         * @default 10
         * @type number
         */
        var graph3dViewNear: number;

        /**
         * Graph3dView组件投影呈现内容的最远距离，该值可根据场景最远范围进行调节设置
         * @default 10000
         * @type number
         */
        var graph3dViewFar: number;

        /**
         * Graph3dView组件投影呈现时，眼睛观察点所在位置
         * @default [0,300,1000]
         * @type Array
         */
        var graph3dViewEye: Array<number>;

        /**
         * Graph3dView组件投影呈现时，眼睛最终锁定的目标中心位置
         * @default [0,0,0]
         * @type Array
         */
        var graph3dViewCenter: Array<number>;

        /**
         * Graph3dView组件投影呈现时，摄像镜头垂直朝上方向
         * @default [0,1,-1e-7]
         * @type Array
         */
        var graph3dViewUp: Array<number>;

        /**
         * 头灯影响范围，默认为`0`代表可照射到无穷远处，如果设置了值则光照射效果随物体远离光影而衰减
         * @default 0
         * @type number
         */
        var graph3dViewHeadlightRange: number;

        /**
         * 头灯颜色
         * @default [1,1,1,1]
         * @type Array
         */
        var graph3dViewHeadlightColor: Array<number>;

        /**
         * 头灯强度，默认为1，大于1增强，小于1减弱
         * @default 1
         * @type number
         */
        var graph3dViewHeadlightIntensity: number;

        /**
         * 是否关闭头灯效果
         * @default false
         * @type boolean
         */
        var graph3dViewHeadlightDisabled: boolean;

        /**
         * 是否关闭雾化效果
         * @default true
         * @type boolean
         */
        var graph3dViewFogDisabled: boolean;

        /**
         * 是否关闭阴影效果
         * @default true
         * @type boolean
         */
        var graph3dViewShadowDisabled: boolean;

        /**
         * 是否关闭 EditHelper
         * @default false
         * @type boolean
         */
        var graph3dViewEditHelperDisabled: boolean;

        /**
         * 雾颜色
         * @default white
         * @type color
         */
        var graph3dViewFogColor: string;

        /**
         * 代表从该距离起物体开始受雾效果影响
         * @default 1
         * @type number
         */
        var graph3dViewFogNear: number;

        /**
         * 代表从该距离之后物体完全看不清
         * @default 2000
         * @type number
         */
        var graph3dViewFogFar: number;

        /**
         * 阴影质量 low：低，medium：中，high：高，ultra：极高
         * @default high
         * @type string
         */
        var graph3dViewShadowQuality: string;

        /**
         * 阴影强度
         * @default 0.3
         * @type number
         */
        var graph3dViewShadowIntensity: number;

        /**
         * 阴影 bias 偏移
         * @default -0.005
         * @type number
         */
        var graph3dViewShadowBias: number;

        /**
         * 阴影柔化半径
         * @default 0.1
         * @type number
         */
        var graph3dViewShadowRadius: number;

        /**
         * 阴影柔化类型 none：无，hard：硬，软：soft
         * @default hard
         * @type string
         */
        var graph3dViewShadowType: string;

        /**
         * 阴影 X 轴角度
         * @default 30
         * @type number
         */
        var graph3dViewShadowDegreeX: number;

        /**
         * 阴影 Y 轴角度
         * @default 30
         * @type number
         */
        var graph3dViewShadowDegreeZ: number;

        /**
         * 节点数量警告线，超过会有告警提示
         * @default 10000
         * @type number
         */
        var graph3dViewDataNumWarningLine: number;

        /**
         * 头灯方向，跟随相机: camera，跟随阴影方向：shadow，任意方向：某一个点例如[0, -1, 0]。
         * @default camera
         * @type string | Array<number>
         */
        var graph3dViewHeadlightDirection: string | Array<number>;

        /**
         * 头灯所在的灯光组, 默认是0
         * @default 0
         * @type number
         */
        var graph3dViewHeadlightGroup: number;

        /**
         * 头灯环境光比例，默认为0.7，即无论灯的角度，头灯都会贡献70%的环境光，剩下30%根据灯的角度决定强弱
         * @default 0.7
         * @type number
         */
        var graph3dViewHeadlightAmbientIntensity: number;

        /**
         * 头灯材质系数，默认值为 0.5
         * @since 7.7.0
         * @default 0.5
         * @type number
         */
        var graph3dViewHeadlightRatioForPhysicalMaterial: number;

        /**
         * 雾化模式，可设置为线性linear、标准exp2两种模式
         * @default linear
         * @type string
         */
        var graph3dViewFogMode: string;

        /**
         * 雾化强度，默认值为：0.0005
         * @default 0.0005
         * @type number
         */
        var graph3dViewFogDensity: number;

        /**
         * 当前 Picker 的绘制精度
         * @default 0.5
         * @type number
         */
        var graph3dViewPickerResolution: number;

        /**
         * 是否开启 UV 裁切使能
         * @default false
         * @type boolean
         */
        var graph3dViewUvClipEnabled: boolean;

        /**
         * 是否允许透射材质
         * @since 7.7.1
         * @default true
         * @type {boolean}
         */
        var graph3dViewTransmissionEnabled: boolean;

        /**
         * 批量染色是否禁用
         * @default true
         * @type boolean
         */
        var graph3dViewBatchBlendDisabled: boolean;

        /**
         * 批量亮度是否启用
         * @default true
         * @type boolean
         */
        var graph3dViewBatchBrightnessDisabled: boolean;

        /**
         * 批量颜色是否禁用
         * @default false
         * @type boolean
         */
        var graph3dViewBatchColorDisabled: boolean;

        /**
         * 是否禁用批量同质
         * @default false
         * @type boolean
         */
        var graph3dViewBatchInstancedDisabled: boolean;

        /**
         * 流光染色模式。模式有：叠加RGB(addRGB)；叠加RGBA(addRGBA)；覆盖A(overrideA)；覆盖RGB(overrideRGB)；覆盖RGBA(overrideRGBA)；相乘RGB(multiplyRGB)；相乘RGBA(multiplyRGBA) .
         * @default addRGB
         * @type string
         */
        var graph3dViewFlowBlendMode: string;

        /**
         * 设置环境光模式，new / legacy 两种模式
         * @default legacy 
         * @type string
         */
        var graph3dViewEnvmapType: string;

        /**
         * Vector 最大的缓存时间
         * @default 50 
         * @type number
         */
        var graph3dMaxVectorCacheTime: number;

        /**
         * Vector 最大的缓存时间
         * @default 50 
         * @type number
         */
        var graph3dEnvmapCapabilityRequire: number;

        /**
         * 折叠组件展开状态图标
         * @type string
         */
        var accordionViewExpandIcon: string;

        /**
         * 折叠组件关闭状态图标
         * @type string
         */
        var accordionViewCollapseIcon: string;

        /**
         * 折叠组件文字颜色
         * @default #FFF
         * @type color
         */
        var accordionViewLabelColor: string;

        /**
         * 折叠组件文字字体
         * @default 12px arial, sans-serif
         * @type string
         */
        var accordionViewLabelFont: string;

        /**
         * 折叠组件抬头背景
         * @default #2C3E50
         * @type color
         */
        var accordionViewTitleBackground: string;

        /**
         * 折叠组件选中背景
         * @default #1ABC9C
         * @type color
         */
        var accordionViewSelectBackground: string;

        /**
         * 折叠组件选中宽度
         * @default 3
         * @type number
         */
        var accordionViewSelectWidth: number;

        /**
         * 折叠组件分隔条颜色
         * @type color
         */
        var accordionViewSeparatorColor: string;

        /**
         * 分割组件分隔条宽度
         * @default 1
         * @type number
         */
        var splitViewDividerSize: number;

        /**
         * 分割组件分隔条背景
         * @default #2C3E50
         * @type color
         */
        var splitViewDividerBackground: string;

        /**
         * 分割组件分隔条拖拽过程透明度
         * @default 0.5
         * @type number
         */
        var splitViewDragOpacity: number;

        /**
         * 分割组件展开合并图标
         * @type string
         */
        var splitViewToggleIcon: string;

        /**
         * 属性组件文字颜色
         * @default #000
         * @type color
         */
        var propertyViewLabelColor: string;

        /**
         * 属性组件文字选中颜色
         * @default #FFF
         * @type color
         */
        var propertyViewLabelSelectColor: string;

        /**
         * 属性组件文字字体
         * @default 12px arial, sans-serif
         * @type string
         */
        var propertyViewLabelFont: string;

        /**
         * 属性组件展开图标
         * @type string
         */
        var propertyViewExpandIcon: string;

        /**
         * 属性组件合并图标
         * @type string
         */
        var propertyViewCollapseIcon: string;

        /**
         * 属性组件背景
         * @default #ECF0F1
         * @type color
         */
        var propertyViewBackground: string;

        /**
         * 属性组件行线是否可见
         * @default true
         * @type boolean
         */
        var propertyViewRowLineVisible: boolean;

        /**
         * 属性组件列线是否可见
         * @default true
         * @type boolean
         */
        var propertyViewColumnLineVisible: boolean;

        /**
         * 属性组件行线颜色
         * @default #D9D9D9
         * @type color
         */
        var propertyViewRowLineColor: string;

        /**
         * 属性组件列线颜色
         * @default #D9D9D9
         * @type color
         */
        var propertyViewColumnLineColor: string;

        /**
         * 属性组件选中背景色
         * @default #1ABC9C
         * @type color
         */
        var propertyViewSelectBackground: string;

        /**
         * 列表组件文字颜色
         * @default #000
         * @type color
         */
        var listViewLabelColor: string;

        /**
         * 列表组件文字选中颜色
         * @default #FFF
         * @type color
         */
        var listViewLabelSelectColor: string;

        /**
         * 列表组件文字字体
         * @default 12px arial, sans-serif
         * @type string
         */
        var listViewLabelFont: string;

        /**
         * 列表组件行线是否可见
         * @default false
         * @type boolean
         */
        var listViewRowLineVisible: boolean;

        /**
         * 列表组件行线颜色
         * @default #D9D9D9
         * @type color
         */
        var listViewRowLineColor: string;

        /**
         * 列表组件选中背景色
         * @default #1ABC9C
         * @type color
         */
        var listViewSelectBackground: string;

        /**
         * 树组件文字颜色
         * @default #000
         * @type color
         */
        var treeViewLabelColor: string;

        /**
         * 树组件文字选中颜色
         * @default #FFF
         * @type color
         */
        var treeViewLabelSelectColor: string;

        /**
         * 树组件文字字体
         * @default 12px arial, sans-serif
         * @type string
         */
        var treeViewLabelFont: string;

        /**
         * 树组件展开状态图标
         * @type string
         */
        var treeViewExpandIcon: string;

        /**
         * 树组件关闭状态图标
         * @type string
         */
        var treeViewCollapseIcon: string;

        /**
         * 树组件行线是否可见
         * @default false
         * @type boolean
         */
        var treeViewRowLineVisible: boolean;

        /**
         * 树组件行线颜色
         * @default #D9D9D9
         * @type color
         */
        var treeViewRowLineColor: string;

        /**
         * 树组件选中背景色
         * @default #1ABC9C
         * @type color
         */
        var treeViewSelectBackground: string;

        /**
         * 表格组件文字颜色
         * @default #000
         * @type color
         */
        var tableViewLabelColor: string;

        /**
         * 表格组件文字选中颜色
         * @default #FFF
         * @type color
         */
        var tableViewLabelSelectColor: string;

        /**
         * 表格组件文字字体
         * @default 12px arial, sans-serif
         * @type string
         */
        var tableViewLabelFont: string;

        /**
         * 表格组件行线是否可见
         * @default true
         * @type boolean
         */
        var tableViewRowLineVisible: boolean;

        /**
         * 表格组件列线是否可见
         * @default true
         * @type boolean
         */
        var tableViewColumnLineVisible: boolean;

        /**
         * 表格组件行线颜色
         * @default #D9D9D9
         * @type color
         */
        var tableViewRowLineColor: string;

        /**
         * 表格组件列线颜色
         * @default #D9D9D9
         * @type color
         */
        var tableViewColumnLineColor: string;

        /**
         * 表格组件选中背景色
         * @default #1ABC9C
         * @type color
         */
        var tableViewSelectBackground: string;

        /**
         * 树表组件文字颜色
         * @default #000
         * @type color
         */
        var treeTableViewLabelColor: string;

        /**
         * 树表组件文字选中颜色
         * @default #FFF
         * @type color
         */
        var treeTableViewLabelSelectColor: string;

        /**
         * 树表组件文字字体
         * @default 12px arial, sans-serif
         * @type string
         */
        var treeTableViewLabelFont: string;

        /**
         * 树表格组件展开状态图标
         * @type string
         */
        var treeTableViewExpandIcon: string;

        /**
         * 树表格组件关闭状态图标
         * @type string
         */
        var treeTableViewCollapseIcon: string;

        /**
         * 树表格组件行线是否可见
         * @default true
         * @type boolean
         */
        var treeTableViewRowLineVisible: boolean;

        /**
         * 树表格组件列线是否可见
         * @default true
         * @type boolean
         */
        var treeTableViewColumnLineVisible: boolean;

        /**
         * 树表格组件行线颜色
         * @default #D9D9D9
         * @type color
         */
        var treeTableViewRowLineColor: string;

        /**
         * 树表格组件列线颜色
         * @default #D9D9D9
         * @type color
         */
        var treeTableViewColumnLineColor: string;

        /**
         * 树表组件选中背景色
         * @default #1ABC9C
         * @type color
         */
        var treeTableViewSelectBackground: string;

        /**
         * 表头组件文字颜色
         * @default #000
         * @type color
         */
        var tableHeaderLabelColor: string;

        /**
         * 表头组件文字字体
         * @default 12px arial, sans-serif
         * @type string
         */
        var tableHeaderLabelFont: string;

        /**
         * 表头组件列线是否可见
         * @default true
         * @type boolean
         */
        var tableHeaderColumnLineVisible: boolean;

        /**
         * 表头组件列线颜色
         * @default #D9D9D9
         * @type color
         */
        var tableHeaderColumnLineColor: string;

        /**
         * 表头组件背景
         * @default #ECF0F1
         * @type color
         */
        var tableHeaderBackground: string;

        /**
         * 表头组件移动状态背景
         * @default rgba(0,0,0,0.35)
         * @type color
         */
        var tableHeaderMoveBackground: string;

        /**
         * 表头组件插入状态颜色
         * @default #1ABC9C
         * @type color
         */
        var tableHeaderInsertColor: string;

        /**
         * 表头组件降序图标
         * @type string
         */
        var tableHeaderSortDescIcon: string;

        /**
         * 表头组件升序图标
         * @type string
         */
        var tableHeaderSortAscIcon: string;

        /**
         * 页签组件间距
         * @default 1
         * @type number
         */
        var tabViewTabGap: number;

        /**
         * 页签组件文字颜色
         * @default #FFF
         * @type color
         */
        var tabViewLabelColor: string;

        /**
         * 页签组件文字字体
         * @default 12px arial, sans-serif
         * @type string
         */
        var tabViewLabelFont: string;

        /**
         * 页签组件背景
         * @default #2C3E50
         * @type color
         */
        var tabViewTabBackground: string;

        /**
         * 页签组件选中宽度
         * @default 3
         * @type number
         */
        var tabViewSelectWidth: number;

        /**
         * 页签组件选中背景
         * @default #1ABC9C
         * @type color
         */
        var tabViewSelectBackground: string;

        /**
         * 页签组件移动状态背景
         * @default rgba(0,0,0,0.35)
         * @type color
         */
        var tabViewMoveBackground: string;

        /**
         * 页签组件插入状态颜色
         * @default #1ABC9C
         * @type color
         */
        var tabViewInsertColor: string;

        /**
         * 工具条组件文字颜色
         * @default #000
         * @type color
         */
        var toolbarLabelColor: string;

        /**
         * 工具条组件文字选中颜色
         * @default #FFF
         * @type color
         */
        var toolbarLabelSelectColor: string;

        /**
         * 工具条组件文字字体
         * @default 12px arial, sans-serif
         * @type string
         */
        var toolbarLabelFont: string;

        /**
         * 工具条组件背景
         * @default #ECF0F1
         * @type color
         */
        var toolbarBackground: string;

        /**
         * 工具条组件选中背景色
         * @default #1ABC9C
         * @type color
         */
        var toolbarSelectBackground: string;

        /**
         * 工具条组件Item的间距
         * @default 8
         * @type number
         */
        var toolbarItemGap: number;

        /**
         * 工具条组件的分隔条颜色
         * @default #868686
         * @type color
         */
        var toolbarSeparatorColor: string;


        /**
         * 数字类型监听器，该监听器将使得input文本输入框只允许输入数学相关字符
         * @type Function
         * @example
         * NumberListener: (function(){
         *      var map = {
         *          46: 1,
         *          8: 1,
         *          9: 1,
         *          27: 1,
         *          13: 1,
         *          109: 1,
         *          110: 1,
         *          189: 1,
         *          190: 1
         *      };
         *      return function(e){
         *          var keyCode = e.keyCode;
         *          if(map[keyCode] || (keyCode === 65 && ht.Default.isCtrlDown(e)) || (keyCode >= 35 && keyCode <= 39)){
         *              return;
         *          }
         *          if ((e.shiftKey || (keyCode < 48 || keyCode > 57)) && (keyCode < 96 || keyCode > 105)) {
         *              e.preventDefault();
         *          }
         *      };
         *  })()
         */
        var numberListener: Function;

        /**
         * 无法加载图片资源时会调用该函数，默认返回空，可自定义返回一个默认的图片
         * @type Function
         * @example
         * ht.Default.handleUnfoundImage = function(name, url) {
         *
         * }
         */
        var handleUnfoundImage: Function;

        /**
         * 图片在加载之后的回调函数
         * @type Function
         * @example
         * ht.Default.handleImageLoaded = function(name, img) {
         *
         * }
         */
        var handleImageLoaded: Function;

        /**
         * 无法加载模型资源时会调用该函数，默认为空，可自定义返回一个默认的模型
         * @type Function
         * @example
         * ht.Default.handleUnfoundModel = function(name, url) {
         *   return ht.Default.createBoxModel();
         * }
         */
        var handleUnfoundModel: Function;

        /**
        * 模型在加载之后的回调函数
        * @type Function
        * @example
        * ht.Default.handleModelLoaded = function(name, img) {
        *
        * }
        */
        var handleModelLoaded: Function;

        /**
         * 默认排序函数
         * @type Function
         * @example
         * ht.Default.sortFunc = function(v1, v2) { 

            }
         */
        var sortFunc: Function;

        /**
         * 悬停延迟，默认 600
         */
        var hoverDelay: number;

        /**
         * 默认是否开启对不透明的物体也启用排序
         * @since 7.7.0
         * @default false
         * @type number
         */
        var graph3dViewOpaqueSortable: boolean;

        /**
         * 加载字体
         * @param url 为json格式的typeface字体的地址
         * @param callback 如果不带callback则为同步加载，带callback则异步加载字体，参数为加载成功的字体名
         */
        function loadFontFace(url: string, callback?: Function): void;

        /**
         * 获得HT的版本号
         * @return {string} 版本号
         */
        function getVersion(): string;

        /**
         * 根据事件对象获取 dom 节点
         * @param {MouseEvent} e 鼠标事件
         */
        function getTarget(e: MouseEvent): HTMLElement;


        /**
         * 根据事件对象获取 dom 节点
         * @param {MouseEvent} e 鼠标事件
         */
        function getTarget(e: MouseEvent): HTMLElement;

        /**
         * 转换路径
         * @param url 
         */
        function convertURL(url: string): string;

        /**
         * 创建一个 Canvas 的 DOM对象
         * @param {HTMLElement} parent 父节点，创建的节点 append 到这个节点下
         * @param {boolean} pointerEvents
         */
        function createCanvas(parent?: HTMLElement, pointerEvents?: boolean): HTMLCanvasElement;

        /**
         * 获取全局下一个id编号
         * @param func 回调函数
         * @param scope 函数域
         * @param args 	函数参数列表
         * @param delay 延迟时间(毫秒)
         */
        function callLater(func: Function, scope?: any, args?: any[], delay?: number): any;

        /**
         * 清除动画 clearTimeout 或者 cancelAnimationFrame
         * @param id 
         * @param timeout 是否为 Timeout
         */
        function cancelLater(id: number, timeout?: boolean): void;

        /**
         * 注册矢量组件类型
         * @param {string} type 类型名称
         * @param {Function} func 绘制函数，例：function(g, rect, comp, data, view)();
         */
        function setCompType(type: string, func: Function | any): void;

        /**
         * 获得注册的矢量组件类型
         * @param {string} type 类型名称
         */
        function getCompType(type: string): Function | Object;

        /**
         * 注册|修改渲染层级，HT内部预定义了两个layer信息，分别是main和top，两个层级对应的priority分别是：main：10000，top：10000000
         * @param layer 层级名
         * @param info info 可定义属性有：priority优先等级，数值类型，值越大表示越上层；ignore是否忽略该层级的渲染，布尔类型；
         */
        function setRenderLayerInfo(layerName: string, info: Object): void;

        /**
         * 获取渲染层级，HT内部预定义了两个layer信息，分别是main和top，两个层级对应的priority分别是：main：10000，top：10000000
         * @param layerName 层级名
         */
        function getRenderLayerInfo(layerName: string): Object;
        /**
         * 阻止事件的默认行为，常用于屏蔽触屏上默认DoubleTap缩放等行为
         * @param {Event} e 事件对象
         */
        function preventDefault(e: Event): void;

        /**
         * 获取窗口信息
         * @example
         * 返回对象示例
         * {
                "target": {},
                "left": 0,
                "top": 0,
                "width": 1234,
                "height": 1034
            }
         */
        function getWindowInfo(): {
            target: HTMLElement,
            left: number,
            top: number,
            width: number,
            height: number
        };

        /**
         * 判断目前是否处于拖拽状态
         * @return {boolean} 是否处于拖拽状态
         */
        function isDragging(): boolean;

        /**
         * 判断是否鼠标左键被按下
         * @param {Event} e 事件对象
         * @return {boolean} 鼠标左键是否被按下
         */
        function isLeftButton(e: Event): boolean;

        /**
        * 判断是否鼠标右键被按下
        * @param {Event} e 事件对象
        * @return {boolean} 鼠标右键是否被按下
        */
        function isRightButton(e: Event): boolean;

        /**
         * 获取当前Touch手指个数
         * @param {Event} e 事件对象
         * @return {number} Touch手指个数
         */
        function getTouchCount(e: Event): number;

        /**
         * 判断是否为双击事件
         * @param {Event} e 事件对象
         * @return {boolean} 是否是双击
         */
        function isDoubleClick(e: Event): boolean;

        /**
         * 判断Shift键是否被按下
         * @param {Event} e 事件对象
         * @return {boolean} Shift键是否被按下
         */
        function isShiftDown(e?: Event): boolean;

        /**
         * 判断是否是 touch 事件
         * @param e 事件对象
         * @returns {boolean} 
         */
        function isTouchEvent(e: UIEvent): boolean;

        /**
         * 判断Ctrl键是否被按下
         * @param {Event} e 事件对象
         * @return {boolean} Ctrl键是否被按下
         */
        function isCtrlDown(e?: Event): boolean;

        /**
         * 判断键盘是否按下 Enter 键
         * @param {Event} e 事件对象
         * @return {boolean} Enter键是否被按下
         */
        function isEnter(e?: Event): boolean;

        /**
         * 判断键盘四否按下 Esc 键
         * @param {Event} e 事件对象
         * @return {boolean} Esc键是否被按下
         */
        function isEsc(e?: Event): boolean;

        /**
         * 判断键盘是否按下 Delete 键
         * @param {Event} e 事件对象
         * @return {boolean} Delete键是否被按下
         */
        function isDelete(e?: Event): boolean;

        /**
         * 判断键盘是否按下空格键
         * @param {Event} e 事件对象
         * @return {boolean} 空格键是否被按下
         */
        function isSpace(e?: Event): boolean;

        /**
         * 判断键盘是否按下方向上键
         * @param {Event} e 事件对象
         * @return {boolean} 方向上键是否被按下
         */
        function isUp(e?: Event): boolean;

        /**
         * 判断键盘是否按下方向左键
         * @param {Event} e 事件对象
         * @return {boolean} 方向左键是否被按下
         */
        function isLeft(e?: Event): boolean;

        /**
         * 判断键盘是否按下方向右键
         * @param {Event} e 事件对象
         * @return {boolean} 方向右键是否被按下
         */
        function isRight(e?: Event): boolean;

        /**
         * 判断键盘是否按下方向下键
         * @param {Event} e 事件对象
         * @return {boolean} 方向下键是否被按下
         */
        function isDown(e?: Event): boolean;

        /**
         * 判断对象是否为 boolean 类型
         * @param obj 对象
         * @return {boolean} 
         */
        function isBoolean(obj: any): boolean;

        /**
         * 判断键盘是否按下 ctrl + A
         * @param {Event} e 事件对象
         * @return {boolean} ctrl + A 是否被按下
         */
        function isSelectAll(e?: Event): boolean;

        /**
         * 判断是否是鼠标事件
         * @param {any} e 事件对象
         * @return {boolean} 是否是鼠标事件
         */
        function isMouseEvent(e?: any): boolean;

        /**
         * 判断对象是否为 INPUT / TEXTAREA / SELECT 节点
         * @param e 对象
         * @return {boolean} 
         */
        function isInput(e?: any): boolean;

        /**
         * 返回client属性坐标
         * @param {Event} e 事件对象
         * @return {Point} client坐标对象
         * @example //返回值示例:
         * {
         *    x: 100,
         *    y: 100
         * }
         */
        function getClientPoint(e: Event): Point;

        /**
         * 返回page属性坐标
         * @param {Event} e 事件对象
         * @return {Object} page坐标对象
         * @example //返回值示例:
         * {
         *    x: 100,
         *    y: 100
         * }
         */
        function getPagePoint(e: Event): Point;

        /**
         * 注册图片
         * @param {string} name 图片名
         * @param {HTMLImageElement|HTMLCanvasElement|string|Object} img img、canvas对象或图片url或base64字符串或矢量对象
         */
        function setImage(name: string, img?: HTMLImageElement | HTMLCanvasElement | string | Object): void;

        /**
         * 注册图片
         * @param {string} name 图片名
         * @param {number} [width] 图片宽度
         * @param {number} [height] 图片高度
         * @param {HTMLImageElement|HTMLCanvasElement|string|Object} img img、canvas对象或图片url或base64字符串或矢量对象
         */
        function setImage(name: string, width?: number, height?: number, img?: HTMLImageElement | HTMLCanvasElement | string | Object): void;

        /**
         * 获得已注册的图片
         * @param {string} name 图片名
         * @param {color} [color] 染色
         * @return {HTMLImageElement|HTMLCanvasElement|Object} 返回已经注册的图片
         */
        function getImage(name: string, color?: string): HTMLImageElement | HTMLCanvasElement | Object;

        /**
         * 全局注册缓存的逻辑，这个方法更适用于项目已经完成要做后期优化，这样可以不用再去修改矢量内容，复杂的图纸运用，而不会因为定义在矢量上全局受影响
         * @param url 
         * @param cache 是否开启缓存
         */
        function setImageCacheRule(url: string, cache: boolean | Function): void;

        /**
         * 获取全局下一个id编号
         * @return {number} id
         */
        function getId(): number;

        /**
         * 获取全局下一个id编号
         * @param {Function} func 回调函数
         * @param {Object} scope 函数域
         * @param {Array} args 函数参数列表
         * @param {number} delay 延迟时间(毫秒)
         */
        function callLater(func: Function, scope?: Object, args?: Array<any>, delay?: number): void;

        /**
         * 传入一个对象参数，以浅拷贝的方式返回一个新的复制对象
         * @param {Object} obj 要复制的对象
         * @return {Object} 新复制的对象
         */
        function clone(obj: any): any;

        /**
         * 返回所有HT预定义类的json结构信息，key为类全路径名，value为类声明(构造函数)
         * @return {Object} 类结构信息
         */
        function getClassMap(): Object;

        /**
         * 传入全路径类字符串名称，返回类定义(构造函数)
         * @param {string} name 类名
         * @return {Function} 类定义(构造函数)
         */
        function getClass(name: string): Function;

        /**
         * 定义类
         * @param {string|Object} className 类名，如果为字符串，自动注册到HT的classMap中，一般使用函数(构造函数)即可
         * @param {Object} superClass 要继承的父类
         * @param {Object} methods 方法和变量声明
         * @example
         * function MyData() {
         * 	   MyData.superClass.constructor.call(this);
         * }
         * ht.Default.def(MyData, Data, {
         * 	   sayHello: function() {
         * 		    console.log('hello');
         * 	   }
         * });
         */
        function def(className: string | Object, superClass: Object, methods: Object): void;

        /**
         * 启动动画
         * @param {Object} paramObj 动画配置对象，请参考入门手册中的动画属性
         * @example
         * ht.Default.startAnim({
         * 	   frames: 60,
         * 	   interval: 16,
         * 	   finishFunc: function() {
         * 		   console.log('finish');
         * 	   },
         * 	   action: function(t) {
         * 		   console.log(t);
         * 	   }
         * });
         */
        function startAnim(paramObj: AnimOption): AnimInstance;

        /**
         * 解析 json 数据
         * @param str json
         */
        function parse(str: string, option?: any): Object;

        /**
         * 计算文字的尺寸
         * @param {string} font 文字字体，如:12px Arial
         * @param {string} text 文字内容
         * @return {Size2d} 文字尺寸
         * @example 
         * //返回值示例:
         * {
         * 	   width: 100,
         * 	   height: 100
         * }
         *
         */
        function getTextSize(font: string, text: string): Size2d;

        /**
        * 获取管线信息缓存
        * @param points 点坐标数组
        * @param segments 定义点连接样式，数组元素为整型值，为空则代表所有点连成直线
        * @param resolution 曲线微分数，默认12
        * @returns {Array<Object>}
        */
        function getLineCacheInfo(points: any[] | List, segments: any[] | List, resolution?: number): Array<Object>;

        /**
         * 获取管线相对偏移的位置及朝向
         * @param cache 线段信息，由  ht.Default.getLineCacheInfo 获取
         * @param offset 偏移，总长需通过 ht.Default.getLineLength 计算
         * @returns {Object}
         */
        function getLineOffset(cache: any, offset: number): { point: ht.Math.Vector3, tangent: ht.Math.Vector3 };

        /**
         * 获取管线的长度
         * @param cache 线段信息，由  ht.Default.getLineCacheInfo 获取
         * @returns {number}
         */
        function getLineLength(cache: any): number;

        /**
         * 绘制文字
         * @param g 画笔对象
         * @param value 文字内容
         * @param font 文字字体
         * @param color 文字颜色
         * @param x 绘制开始的x坐标
         * @param y 绘制开始的y坐标
         * @param width 绘制的宽度
         * @param height 绘制的高度
         * @param align 文字水平对齐方式，可选值为left|center|right
         * @param vAlign 文字垂直对齐方式，可选值为top|middle|bottom
         * @param decoration 文字修饰方式，可选值为underline|overline|strikethrough
         * @example function drawText(g, 'Hello, HT', '12px Arial', 'red', 0, 0, 200, 100, 'center', 'middle');
         */
        function drawText(g: CanvasRenderingContext2D, value: string, font: string | null, color: string, x: number, y: number, width: number, height: number, align?: 'left' | 'center' | 'right', vAlign?: 'top' | 'middle' | 'bottom', decoration?: 'underline' | 'overline' | 'strikethrough'): void;

         /**
         * 绘制文字
         * @param g 画笔对象
         * @param lines 字符串数组
         * @param rect 区域
         * @param font 文字字体
         * @param color 文字颜色
         * @param align 文字水平对齐方式，可选值为left|center|right，默认是 'left'
         * @param decoration 文字修饰方式，可选值为underline|overline|strikethrough
         * @param letterGap 文字字符间距
         * @param strokeWidth 文字描边宽度
         * @param strokeColor 文字描边颜色
         */
         function drawBreakableText(g: CanvasRenderingContext2D, lines: string[], rect: Rect, font: string, color: string, align?: 'left' | 'center' | 'right', decoration?: 'underline' | 'overline' | 'strikethrough', letterGap?: number, strokeWidth?: number, strokeColor?: string): void;

        /**
         * 判断一个字符串是否以指定字符串结尾，如果是则返回 true，否则返回 false
         * @param string 字符串
         * @param ends 结尾字符串
         * @since 7.7.3
         */
        function endsWith(string: string, ends: string): boolean;

        /**
         * 获取两点之间距离，或向量长度
         * @param {Object|Array} p1 第一个点的坐标(格式：\{x: x, y: y\})或第一个向量(格式：[x, y, z])
         * @param {Object|Array} p2 第二个点的坐标(格式：\{x: x, y: y\})或第二个向量(格式：[x, y, z])
         * @return {number} 距离
         * @example 
         * //二维两点距离
         * var distance = getDistance({x: 0, y: 0}, {x: 10, y: 0});// distance equals 10
         * //三维两点距离
         * var distance3d = getDistance([0, 0, 0], [0, 10, 0]);// distance3d equals 10
         */
        function getDistance(p1: Object | Array<number>, p2: Object | Array<number>): number;

        /**
         * 返回比color更亮的颜色
         * @param {color} color 原始颜色
         * @param {number} [factor] 变化因子，默认为40，允许值0~100
         * @example
         * var newColor = brighter('#f00');
         * @return {color} 新的颜色
         */
        function brighter(color: string, factor?: number): string;

        /**
         * 返回比color更暗的颜色
         * @param {color} color 原始颜色
         * @param {number} [factor] 变化因子，默认为40，允许值0~100
         * @return {color} 新的颜色
         * @example
         * var newColor = darker('#f00');
         */
        function darker(color: string, factor?: number): string;

        /**
         * 将点组合成矩形
         * @param {Object} p1 第一个点或点数组
         * @param {Object} p2 第二个点
         * @return {Object} 组合的矩形
         * @example 
         * //组合两点：
         * var rect = unionPoint({x: 0, y: 0}, {x: 100, y: 100});
         * //rect结果：
         * {
         * 	   x: 0,
         * 	   y: 0,
         * 	   width: 100,
         * 	   height: 100
         * }
         * 组合多点：
         * var rect unionPoint([{x: 0, y: 0}, {x: 50, y: 50}, {x: 100, y: 100}]);
         * //rect结果：
         * {
         * 	   x: 0,
         * 	   y: 0,
         * 	   width: 100,
         * 	   height: 100
         * }
         */
        function unionPoint(p1: Point | Point[], p2?: Point): Rect;

        /**
         * 将两个矩形区域union融合成新的矩形区域
         * @param {Object} rect1 第一个矩形区域
         * @param {Object} rect2 第二个矩形区域
         * @return {Object} 新的矩形区域
         * @example 
         * var rect = unionRect( {x: 0, y: 0, width: 100, height: 100}, {x: 0, y: 0, width: 200, height: 200});
         * //rect结果：
         * {
         * 	   x: 0,
         * 	   y: 0,
         * 	   width: 200,
         * 	   height: 200
         * }
         */
        function unionRect(rect1: Rect, rect2: Rect): Rect;

        /**
         * 判断point是否包含在rect的矩形区域里
         * @param {Object} rect 矩形
         * @param {Object} point 点
         * @return {boolean} 矩形是否包含点
         * @example 
         * containsPoint({x: 0, y: 0, width: 100, height: 100}, {x: 50, y: 50});//true
         */
        function containsPoint(rect: Rect, point: Point): boolean;

        /**
         * 判断矩形区域rect1是否包含矩形区域rect2
         * @param {Object} rect1 矩形1
         * @param {Object} rect2 矩形2
         * @return {boolean} 矩形1是否包含矩形2
         * @example 
         * containsRect({x: 0, y: 0, width: 100, height: 100}, {x: 0, y: 0, width: 10, height: 10});//true
         */
        function containsRect(rect1: Rect, rect2: Rect): boolean;

        /**
         * 判断矩形区域rect1和矩形区域rect2是否相交
         * @param {Object} rect1 矩形1
         * @param {Object} rect2 矩形2
         * @return {boolean} 两个矩形是否相交
         * @example 
         * function intersectsRect({x: 0, y: 0, width: 100, height: 100}, {x: 0, y: 0, width: 200, height: 200})//true
         */
        function intersectsRect(rect1: Rect, rect2: Rect): boolean;

        /**
         * 获得两个矩形的相交区域
         * @param {Object} rect1 矩形1
         * @param {Object} rect2 矩形2
         * @return {Object} 相交的矩形区域，如果没有相交，返回null
         * @example 
         * var rect intersection({x: 0, y: 0, width: 100, height: 100}, {x: 50, y: 50, width: 200, height: 200})
         * //rect结果：
         * {
         * 	   x: 50,
         * 	   y: 50,
         * 	   width: 50,
         * 	   height: 50
         * }
         */
        function intersection(rect1: Rect, rect2: Rect): Rect;

        /**
         * 
         * @param dom 
         * @param rect 
         */
        function layout(dom: HTMLElement, rect: Rect): void;

        /**
         * 改变rect大小，上下左右分别扩展extend的大小
         * @param {Object} rect 原始矩形
         * @param {number} extend 扩展大小
         * @example 
         * var rect = {x: 0, y: 0, width: 100, height: 100};
         * grow(rect, 2);
         * //rect结果：
         * {
         * 	   x: -2,
         * 	   y: -2,
         * 	   width: 104,
         * 	   height: 104
         * }
         */
        function grow(rect: Rect, extendX: number, extendY?: number): void;

        /**
         * 获取交互点的逻辑坐标，使用视图对象上的此方法更为便捷
         * @param {Event} e 事件对象
         * @param {Object} view 视图对象
         * @param {number} translateX 水平偏移
         * @param {number} translateY 垂直偏移
         * @param {number} zoomX 水平缩放
         * @param {number} zoomY 垂直缩放
         * @return {Object} 逻辑点坐标
         */
        function getLogicalPoint(e: MouseEvent, view: Object, translateX: number, translateY: number, zoomX: number, zoomY: number): Point;

        /**
         * 删除指定的DOM对象
         * @param {Element} domElement DOM对象
         * @return {boolean} 操作是否成功
         */
        function removeHTML(domElement: HTMLElement): boolean;

        /**
         * 返回ToolTip的相应div对象，可获取进行风格自定义
         * @return {Element} ToolTip相应的div对象
         */
        function getToolTipDiv(): HTMLElement;

        /**
         * 判断ToolTip是否正在显示状态
         * @return {boolean} ToolTip是否显示
         */
        function isToolTipShowing(): boolean;

        /**
         * 隐藏正在显示的ToolTip
         */
        function hideToolTip(): boolean;

        /**
         * 显示ToolTip
         * @param {Event|Object} eventOrPoint 鼠标事件对象或点坐标
         * @param {string} innerHTML ToolTip的内容
         */
        function showToolTip(eventOrPoint: Event | Object, innerHTML: string): void;

        /**
         * 启动拖拽，自定义交互时可能用到
         * @param {Object} interactor 交互器
         * @param {Event} e 事件对象
         */
        function startDragging(interactor: Object, e: Event): void;

        /**
         * 获得所有注册图片的信息对象
         * @return {Object} 已注册图片的映射表
         */
        function getImageMap(): Object;

        /**
         * 获得所有注册模型的信息对象
         * @return {Object} 已注册模型的映射表
         */
        function getShape3dModelMap(): Object;

        /**
         * 将不连续曲线转化成Graph3dView#setBoundaries(bs)需要的参数格式
         * @param {Array} points 曲线上的点坐标数组
         * @param {Array} segmets 曲线上的线段类型数组
         * @param {number} resolution 曲线微分数
         * @return {Array} 适合Graph3dView#setBoundaries(bs)需要的参数格式
         */
        function toBoundaries(points: Array<Object>, segments: Array<Object>, resolution: number): Array<number>;

        /**
         * 返回当前键盘按键信息，key为键的keyCode，如果按下则值为true
         * @return {Object} 键盘按键信息
         */
        function getCurrentKeyCodeMap(): Object;

        /**
         * 以x,y为中心绘制img图片
         * @param {CanvasRenderingContext2D} g 画笔对象
         * @param {HTMLImageElement|HTMLCanvasElement|Object} img 要绘制的图片(img对象、canvas对象或矢量对象)
         * @param {number} x 中心点x坐标
         * @param {number} y 中心点y坐标
         * @param {Data} data 要绑定的Data对象
         * @param {Object} view 要绑定的视图对象
         * @param {color} color 染色
         */
        function drawCenterImage(g: CanvasRenderingContext2D, img: HTMLImageElement | HTMLCanvasElement | Object, x: number, y: number, data?: Data, view?: Object, color?: string): void;

        /**
         * 在矩形位置内绘制图片
         * @param {CanvasRenderingContext2D} g 画笔对象
         * @param {HTMLImageElement|HTMLCanvasElement|object} img 要绘制的图片(img对象、canvas对象或矢量对象)
         * @param {string} stretch 拉伸类型(uniform/centerUniform/fill)，7.7.0 后增加(cover/center)
         * @param {number} x 矩形左上角x坐标
         * @param {number} y 矩形左上角y坐标
         * @param {number} w 矩形宽度
         * @param {number} h 矩形高度
         * @param {Data} data 要绑定的Data对象
         * @param {Object} view 要绑定的视图对象
         * @param {color} color 染色
         * @param clip 是否裁切
         * @param blendMode 染色模式
         */
        function drawStretchImage(g: CanvasRenderingContext2D, img: HTMLImageElement | HTMLCanvasElement | object, stretch: string, x: number, y: number, w: number, h: number, data?: Data, view?: ht.View, color?: string, clip?: boolean, blendMode?: 'multiply' | 'override' | 'override_rgb' | 'override_a'): void;

        /**
         * 将图片转换成Canvas对象
         * @param {HTMLImageElement|Object} image 要转换的图片(img对象或矢量对象)
         * @param {number} width 新canvas的宽度
         * @param {number} height 新canvas的高度
         * @param {string} stretch 拉伸类型(uniform/centerUniform/fill)
         * @param {Data} data 要绑定的Data对象
         * @param {Object} view 要绑定的视图对象
         * @param {color} color 染色
         * @return {HTMLCanvasElement} canvas对象
         */
        function toCanvas(image: HTMLImageElement | Object, width?: number, height?: number, stretch?: string, data?: Data, view?: Object, color?: string, ratio?: number, blendMode?: string): HTMLCanvasElement;

        /**
         * 创建DOM对象
         * @param {string} tagName DOM类型(如div、a、span等)
         * @param {string} borderColor 边框颜色
         * @param {string} font 字体
         * @param {string} value 内容
         * @return {Element} DOM对象
         */
        function createElement(tagName: string, borderColor?: string, font?: string, value?: string): Element;

        /**
         * 判断交互事件所处位置是否在View组件之上，一般用于Drog And Drop的拖拽操作判断
         * @param {Event} event 事件对象
         * @param {Object} view 视图对象
         * @return {boolean}
         */
        function containedInView(event: Event, view: Object): boolean;

        /**
         * 判断目前系统是否处于隔离状态，处于隔离状态时host吸附和Group组等图元间的联动关系将会被停止
         * @return {boolean} 是否处于隔离状态
         */
        function isIsolating(): boolean;

        /**
         * 设置系统的隔离状态，处于隔离状态时host吸附和Group组等图元间的联动关系将会被停止
         * @param {boolean} isolating 新的状态
         */
        function setIsolating(isolating: boolean): void;

        /**
         * 将颜色转换为rgba格式
         * @param {color} color 旧格式的颜色
         * @return {Array} rgba格式的颜色
         */
        function toColorData(color: string): Array<number>;

        /**
         * 绘制图片
         * @param {CanvasRenderingContext2D} g 画笔对象
         * @param {HTMLImageElement|HTMLCanvasElement|Object} image 要绘制的图片(img对象、canvas对象或矢量对象)
         * @param {number} x 绘制范围左上角x坐标
         * @param {number} y 绘制范围左上角y坐标
         * @param {number} width 绘制范围宽度
         * @param {number} height 绘制范围高度
         * @param {Data} data 要绑定的Data对象
         * @param {Object} view 要绑定的视图对象
         * @param {color} blendColor 染色
         */
        function drawImage(g: CanvasRenderingContext2D, image: HTMLImageElement | HTMLCanvasElement | Object, x: number, y: number, width: number, height: number, data?: Data, view?: Object, blendColor?: string): void;

        /**
         * 
         * @param g 画笔
         * @param points 顶点信息
         * @param segments 线段信息
         * @param closePath 是否闭合
         */
        function drawPoints(g: CanvasRenderingContext2D, points: Point[], segments?: number[], closePath?: boolean): void;

        /**
         * 返回当前矢量组件comp，即function compStack[0]，一般用于矢量值绑定func动态调用时使用
         * @return {Object} 矢量组件comp
         */
        function getCurrentComp(): Object;

        /**
         * 返回当前矢量组件上一层comp，即function compStack[1]，一般用于矢量值绑定func动态调用时使用
         * @return {Object} 矢量组件comp
         */
        function getParentComp(): Object;

        /**
         * 注册连线类型
         * @param {string} type 连线类型名
         * @param {Function} func 决定连线走向的函数
         * @example 
         * function setEdgeType('customEdge', function(edge, gap, graphView) {
         *     return {
         *         points: points;
         *         segments: segments;
         *     }
         * })
         */
        function setEdgeType(type: string, func: Function): void;

        /**
         * 获取连线类型函数
         * @param {string} type 连线类型名
         * @return {Function} 连线类型函数
         */
        function getEdgeType(type: string): Function;

        /**
         * 注册3D模型，请参考modeling建模手册
         * @param {string} name 模型名
         * @param {Object} model 模型内容
         */
        function setShape3dModel(name: string, model: Object): void;

        /**
         * 注册材质，请参考材质手册
         * @since 7.7.0
         * @param {string} name 材质名
         * @param {Object} model 材质内容
         */
        function setMaterial(name: string, material: Object): void;

        /**
         * 返回所注册的3D模型
         * @param {string} name 模型名
         * @return {Object} 模型
         */
        function getShape3dModel(name: string): Object;

        /**
         * 从注册列表中获取 3D 模型，该方法直接从注册列表中获取，避免发起 http 请求
         * @param name 模型名
         * @return {Object} 模型对象
         */
        function getShape3dModelFromMemory(name: string): Object;

        /**
         * 将一组JSON描述的缩放、移动和旋转等操作转换成对应的变化矩阵
         */
        function createMatrix(array: Array<number>, matrix: Object): Object;

        /**
         * 将指定矢量或顶点，通过矩阵转换运算出变化后的新矢量或顶点位置
         */
        function transformVec(vec: Object, matrix: Object): Object;

        /**
         * 构建六面体模型，该模型的六个面显示的颜色和贴图都将一样
         * @returns 六面体模型
         */
        function createBoxModel(): Object;

        /**
         * 构建圆角矩形体模型
         * @param top 是否有顶部
         * @param bottom 是否有底部
         * @returns 圆角矩形体模型
         */
        function createRoundRectModel(top: boolean, bottom: boolean): Object;

        /**
         * 构建星形体模型
         * @param top 是否有顶部
         * @param bottom 是否有底部
         * @returns 星形体模型
         */
        function createStarModel(top: boolean, bottom: boolean): Object;

        /**
         * 构建矩形体模型
         * @param top 是否有顶部
         * @param bottom 是否有底部
         * @returns 矩形体模型
         */
        function createRectModel(top: boolean, bottom: boolean): Object;

        /**
         * 构建三角形体模型
         * @param top 是否有顶部
         * @param bottom 是否有底部
         * @returns 三角形体模型
         */
        function createTriangleModel(top: boolean, bottom: boolean): Object;

        /**
         * 构建直角三角形体模型
         * @param top 是否有顶部
         * @param bottom 是否有底部
         * @returns 直角三角形体模型
         */
        function createRightTriangleModel(top: boolean, bottom: boolean): Object;

        /**
         * 构建平行四边形体模型
         * @param top 是否有顶部
         * @param bottom 是否有底部
         * @returns 平行四边形体模型
         */
        function createParallelogramModel(top: boolean, bottom: boolean): Object;

        /**
         * 构建梯形体模型
         * @param top 是否有顶部
         * @param bottom 是否有底部
         * @returns 梯形体模型
         */
        function createTrapezoidModel(top: boolean, bottom: boolean): Object;

        /**
         * 构建光滑球体模型
         * @param hResolution 水平方向微分段数
         * @param vResolution 垂直方向微分段数
         * @param hStart 水平方向起始角度，默认为 0
         * @param hArc 水平方向总弧度，默认为 Math.PI * 2
         * @param vStart 垂直方向起始角度，默认为 0
         * @param vArc 垂直方向总弧度，默认为 Math.PI
         * @param radius 球体半径，默认为 0.5
         * @returns 光滑球体模型
         */
        function createSmoothSphereModel(hResolution?: number, vResolution?: number, hStart?: number, hArc?: number, vStart?: number, vArc?: number, radius?: number): Object;

        /**
         * 构建球体模型
         */
        function createSphereModel(side: number, sideFrom: number, sideTo: number, from: number, to: number, resolution: number): Object;

        /**
         * 构建光滑圆锥体模型
         * @param bottom 是否有底部
         * @param resolution 微分段数
         * @param start 起始角度，默认为 0
         * @param arc 总弧度，默认为 Math.PI * 2
         * @param radius 底部半径，默认为 0.5
         * @returns 光滑圆锥体模型
         */
        function createSmoothConeModel(bottom: number, resolution: number, start: number, arc: number, radius: number): Object;

        /**
         * 构建圆锥体模型
         * @param side 总边数
         * @param sideFrom 起始边索引
         * @param sideTo 结束边索引
         * @param from 是否有起始面
         * @param to 是否有结束面
         * @param bottom 是否有底部
         * @returns 圆锥体模型
         */
        function createConeModel(side: number, sideFrom: number, sideTo: number, from: number | boolean, to: number | boolean, bottom: number | boolean): Object;

        /**
         * 构建光滑圆柱体模型
         * @param resolution 圆柱微分段数
         * @param top 是否有顶部
         * @param bottom 是否有底部
         * @param topRadius 顶部半径，默认为 0.5
         * @param bottomRadius 底部半径，默认为 0.5
         * @param start 起始角度，默认为 0
         * @param arc 总弧度，默认为 Math.PI * 2
         * @param height 圆柱高度，默认为 1
         * @returns 光滑圆柱体模型
         */
        function createSmoothCylinderModel(resolution: number, top: number, bottom: number, topRadius: number, bottomRadius: number, start: number, arc: number, height: number): Object;

        /**
         * 构建圆柱体模型
         * @param side 总边数
         * @param sideFrom 起始边索引
         * @param sideTo 结束边索引
         * @param from 是否有起始面
         * @param to 是否有结束面
         * @param top 是否有顶部
         * @param bottom 是否有底部
         * @returns 圆柱体模型
         */
        function createCylinderModel(side: number, sideFrom: number, sideTo: number | boolean, from: number | boolean, to: number | boolean, top: number | boolean, bottom: number | boolean): Object;

        /**
         * 构建光滑圆环体模型
         * @param radius 圆环半径位置
         * @param tubeRadius 截面圆形半径大小
         * @param hResolution 圆环水平方向微分段数
         * @param vResolution 截面圆形微分段数
         * @param start 起始角度，默认为0
         * @param arc 总弧度，默认为Math.PI*2
         * @returns 光滑圆环体模型
         */
        function createSmoothTorusModel(radius: number, tubeRadius: number, hResolution: number, vResolution: number, start: number, arc: number): Object;

        /**
         * 构建圆环体模型
         * @param side 总边数
         * @param sideFrom 起始边索引
         * @param sideTo 结束边索引
         * @param from 是否有起始面
         * @param to 是否有结束面
         * @param radius 圆环的管半径，默认值为0.17，可取值范围0~2.5
         * @param resolution 截面圆形微分段数
         * @returns 圆环体模型
         */
        function createTorusModel(side: number, sideFrom: number, sideTo: number, from: number, to: number, radius: number, resolution: number): Object;

        /**
         * 根据xz平面多边形，挤压形成3D模型
         * @param array 定义xz平面的所有点坐标，格式为：[x1, z1, x2, z2, ...]
         * @param segments 定义点连接样式，数组元素为整型值，为空则代表所有点连成直线
         * @param top 是否有顶部
         * @param bottom 是否有底部
         * @param resolution 微分段数
         * @param repeatUVLength 默认为空，设置值后顶部和底部的贴图将根据制定长度值进行重复
         * @param tall 模型高度，默认为 0.5
         * @param elevation 模型中心的 y 轴位置，默认值为 0
         */
        function createExtrusionModel(array: Array<number>, segments: Array<Object>, top: number, bottom: number, resolution: number, repeatUVLength: number, tall: number, elevation: number): Object;

        /**
         * 根据xy平面的曲线，环绕一周形成光滑3D模型
         * @param array 定义 xy 平面的所有点坐标，格式为：[x1, y1, x2, y2, ...]
         * @param segments 定义点连接样式，数组元素为整型值，为空则代表所有点连成直线
         * @param vResolution 曲线微分段数
         * @param start 起始角度，默认为 0
         * @param arc 总弧度，默认为 Math.PI*2
         * @param hResolution 水平环绕微分段数 
         */
        function createSmoothRingModel(array: Array<number>, segments: Array<Object>, vResolution: number, start: number, arc: number, hResolution: number): Object;

        /**
         * 根据xy平面的曲线，环绕一周形成3D模型
         * @param array 定义xy平面的所有点坐标，格式为：[x1, y1, x2, y2, ...]
          * @param segments 定义点连接样式，数组元素为整型值，为空则代表所有点连成直线
          * @param resolution 曲线微分段数
          * @param top 是否有顶部
          * @param bottom 是否有底部
          * @param side 总边数
          * @param sideFrom 起始边索引
          * @param sideTo 结束边索引
          * @param from 是否有起始面
          * @param to 是否有结束面
         */
        function createRingModel(array: Array<number>, segments: Array<Object>, resolution: number, top: number, bottom: number, side: number, sideFrom: number, sideTo: number, from: number, to: number): Object;

        /**
         * 注册3d图元的批量信息，用于优化大数据量图元绘制性能，详细用法请参考批量手册
         * @param {string} name 批量名
         * @param {Object} batchInfo 批量信息
         */
        function setBatchInfo(name: string, batchInfo: Object): void;

        /**
         * 获取已注册的批量信息
         * @param {string} name 批量名
         * @return {Object} 批量信息
         */
        function getBatchInfo(name: string): Object;

        /**
         * 传入参数是否是对象
         * @param obj 
         * @return {boolean}
         */
        function isObject(obj: any): boolean;

        /**
         * 传入参数是否是数值
         * @param o 
         * @return {boolean}
         */
        function isNumber(o: any): o is number;

        /**
        * 多段传入参数是否是字符串
        * @param obj 
        * @return {boolean}
        */
        function isString(obj: any): obj is string;

        /**
         * @description: 绘制边框
         * @param {CanvasRenderingContext2D} g 画笔对象
         * @param {string} borderColor
         * @param {number} x 矩形左上角x坐标
         * @param {number} y 矩形左上角y坐标
         * @param {number} width 矩形宽度
         * @param {number} height 矩形高度
         * @param {number} borderWidth 边框宽度
         */
        function drawBorder(g: CanvasRenderingContext2D, borderColor: string, x: number, y: number, width: number, height: number, borderWidth: number): void;

        /**
         * @description: 绘制圆角矩形路径
         * @param {CanvasRenderingContext2D} g 画笔对象
         * @param {number} x 绘制开始的x坐标
         * @param {number} y 绘制开始的y坐标
         * @param {number} width 绘制的宽度
         * @param {number} height 绘制的高度
         * @param {number} topLeftRadius 左上角圆角半径，如果后面三个参数为空，表示4个圆角的半径
         * @param {number} topRightRadius 右上角圆角半径
         * @param {number} bottomLeftRadius 左下角圆角半径
         * @param {number} bottomRightRadius 右下角圆角半径
         * @return: 
         */
        function drawRoundRect(g: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, topLeftRadius?: number, topRightRadius?: number, bottomLeftRadius?: number, bottomRightRadius?: number): void;

        /**
         * 在指定区域，创建一个渐进色
         * @param {CanvasRenderingContext2D} g 画笔对象
         * @param type 渐进类型，可取值：'linear.southwest','linear.southeast','linear.northwest','linear.northeast', 'linear.north','linear.south','linear.west','linear.east', 'radial.center','radial.southwest','radial.southeast','radial.northwest','radial.northeast', 'radial.north','radial.south','radial.west','radial.east', 'spread.horizontal','spread.vertical','spread.diagonal','spread.antidiagonal', 'spread.north','spread.south','spread.west','spread.east'
         * @param background 背景色
         * @param gradientColor 渐进色
         * @param x 绘制开始的x坐标
         * @param y 绘制开始的y坐标
         * @param w 绘制的宽度
         * @param h 绘制的高度
         */
        function createGradient(g: CanvasRenderingContext2D, type: string, background: string, gradientColor: string, x: number, y: number, w: number, h: number): CanvasGradient;

        /**
         * 创建一个渐变图像，返回 canvas
         * @param size 图像宽高
         * @param colors 颜色数组
         * @param colorStopList 颜色停止点，需要跟颜色数组对应
         * @param rotation 旋转角度
         * @example
         * ht.Default.createGradientImage(100, ['#fff', '#000'],  [0, 1], 0.5)
         * @returns {HTMLCanvasElement}
         */
        function createGradientImage(size: number, colors: Array<string>, colorStopList: Array<number>, rotation?: number): HTMLCanvasElement;

        /**
         * 创建一个 div
         * @param hidden 超出是否隐藏，即 style.overflow 是否为 hidden
         * @param parent 父级 dom
         */
        function createDiv(hidden?: boolean, parent?: HTMLElement): HTMLDivElement;

        /**
         * 创建一个 div
         * @param hidden 超出是否隐藏，即 style.overflow 是否为 hidden
         */
        function createView(hidden?: boolean): HTMLDivElement;

        /**
         * 创建一个灰色背景 Div
         * @param image 图片地址
         * @param bubbles 是否阻止冒泡
         */
        function createDisabledDiv(image?: URL, bubbles?: boolean): HTMLDivElement;

        /**
         * 将指定视图对象或 dom 加入到 body 下，如果全屏时，则加入到全屏节点下
         * @param view 
         */
        function appendToScreen(view: Object | Element): void;

        function getMSMap(): any;

        /**
         * 判断是否为数组
         * @param obj 判断对象
         */
        function isArray(obj: any): obj is Array<any>;

        /**
         * 判断是否为函数
         * @param obj 判断对象
         */
        function isFunction(obj: any): boolean;

        /**
         * 设置属性
         * @param data 节点或 dataModel
         * @param type 属性类型，dataModel 不支持 style 类型 
         * @param name 属性名称
         * @param value 属性值
         */
        function setPropertyValue(data: Data | DataModel, type: null | 'style' | 'attr' | 'field', name: string, value: any): void;

        /**
         * 获取属性
         * @param data 节点或 dataModel
         * @param type 属性类型，dataModel 不支持 style 类型
         * @param name 属性名称
         */
        function getPropertyValue(data: Data | DataModel, type: null | 'style' | 'attr' | 'field', name: string): any;

        /**
         * 将对象序列化为字符串
         * @param json 要序列化的对象
         * @param space 指定缩进用的空白字符串
         * @param encode 是否加密
         */
        function stringify(json: any, space?: number | string, encode?: boolean): string;


        /**
         * 将一组折线曲线化
         * @param listOrNode 节点或者点数组
         * @param radius 拐角弧度，
         */
        function toRoundedCorner(listOrNode: List | Shape | Array<any>, radius: number): any;

        /**
         * 获取连接类型信息，若无 actionType 则返回 gv 正使用的连接动作
         * @param gv 
         * @param actionType 
         */
        function getConnectAction(gv: graph.GraphView, actionType?: string): any;

        /**
         * 注册连接动作
         * @param actionType 动作名
         * @param action 动作函数
         * @param extraInfo 额外信息，可以定义可见，删除（垃圾桶）的可见与否，处理逻辑函数
         */
        function setConnectAction(actionType: string, action: ConnectActionFunc, extraInfo?: ConnectActionExtraInfo): void;

        /**
         * 异步加载文件
         * @param urls url 字符串或者多个url，为字符串数据
         * @param callback 回调函数，仅有一个参数，为请求结果
         * @param option 选项，可以设置 method,responseType
         */
        function xhrLoad(urls: string | string[], callback: Function, option?: Object): void;

        /**
         * 判断对象是否为空
         * @param urls url 字符串或者多个url，为字符串数据
         */
        function isEmptyObject(obj: Object): boolean;

        /**
         * 根据传入名称 property 返回一个 getProperty 方法名
         * @param name 
         */
        function getter(name: string): string;

        /**
         * 根据传入名称 property 返回一个 setProperty 方法名
         * @param name 
         */
        function setter(name: string): string;

        /**
          * 初始化一个 canvas 的尺寸
          * @param canvas 
          * @param width 宽
          * @param height 高
          * @param ratio 像素比，默认使用 devicePixcelRatio
          */
        function setCanvas(canvas: HTMLCanvasElement, width: number, height: number, ratio?: number): void;

        /**
         * 移动节点
         * @param {Array<Node>} nodeList 节点数字
         * @param {number} x x轴移动距离
         * @param {number} y y轴移动距离
         */
        function moveDatas(nodeList: Array<Node>, x: number, y: number): void;

        /**
         * number 序列化时，数值类型数据的最大精度值，默认是 5
         * @default 5
         * @type number 
         */
        var NumberDigits: number;

        /**
         * 是否开启 Touch 支持，默认为开启状态
         * @default true
         * @type boolean
         */
        var mockTouch: boolean;

        /**
         * 图像缓存阈值
         * @default 20
         * @type number
         */
        var imageCacheThreshold: number;

        /**
         * 单击延迟, onClick 事件之后，延迟时间内如果有再次点击就判定为双击
         * @default 200
         * @type number
         */
        var clickDelay: number;

        /**
         * 向类中添加方法或属性值
         * @param {any} clazz 类
         * @param {Object} o 要添加的属性或者方法
         * @param {boolean} keepExist 同名情况是否覆盖已存在
         */
        function addMethod(clazz: any, o: Object, keepExist: boolean): any;

        /**
         * 字符串编码
         * @param {string} str 字符串
         * @returns {string} 
         */
        function encodeString(str: string): string;

        /**
         * 编码字符串键
         * @default null
         */
        var encodeStringKey: string;

        /**
         * 字符串解码
         * @param {string} str 字符串
         * @returns {string} 
         */
        function decodeString(str: string): string;

        /**
         * 获取当前视图
         * @param {string} str all：获取所有视图，2d: 获取2d视图，3d：获取3d视图 
         */
        function findView(str?: string): any;

        /**
         * 获取所有已注册的组件
         * @returns {Object}
         */
        function getCompTypeMap(): Object;

        /**
         * 判断图片有没有加载
         * @param image 图片
         * @param node 
         * @param view 
         */
        function isImageComplete(image: string, node?: Node, view?: graph.GraphView): boolean;

        /**
         * 加载资源地址之前会调用，在这个方法里回去调用 ht.Default.convertURL 去处理 url 地址
         * @param {string} url 资源地址
         * @returns {string} 返回处理过的 url 地址
         */
        function beforeLoadURL(url: string): string;

        /**
         * RefGraph 在加载之后的回调函数，可重载
         * @param refgraph 
         * @param list 节点集合
         * @param json 
         */
        function handleRefGraphLoaded(refgraph: RefGraph, list: List, json: Object): void;

        /**
         * 组件在加载之后的回调，可重载
         * @param url 组件地址
         * @param json 组件json 
         */
        function handleCompTypeLoaded(url: string, json: Object): void;

        /**
         * 更新 tooltip 的内容
         * @param content 内容
         */
        function updateToolTipContent(content: string): void;

        /**
         * 默认设置 block 组合大小的最小限制
         * @default 1
         * @type number
         */
        var blockMinSize: number;

        /**
         * 默认文本节点 ht.Text 额外宽度
         * @default 4
         * @type number
         */
        var textExtraWidth: number;

        /**
         * 默认两次双击之间的间隔事件
         * @default 500
         * @type number
         */
        var doubleClickSpeed: number;

        /**
         * 默认双击的两次点击间隔范围
         * @default 1
         * @type number
         */
        var doubleClickRange: number;

        /**
         * 默认触摸双击的两次点击间隔范围
         * @default 20
         * @type number
         */
        var doubleTouchRange: number;

        /**
         * 默认触摸移动阈值
         * @default 20
         * @type number
         */
        var touchMoveThreshold: number;

        /**
         * 获取 2D 上线和面的交点信息
         * @param {Point} p1 点
         * @param {Point} p2 点
         * @param {Rect} r 面
         * @example
         * ht.Default.intersectionLineRect({x: 0, y: 0}, {x: 0, y : 10}, {x: 0, y: 0, width: 100, height: 100})
         * @returns Point
         */
        function intersectionLineRect(p1: Point, p2: Point, r: Rect): Point;

        /**
         * 获取 2D 上两条线之间的交点
         * @param {number} a1x 第一条线，点1 x 轴位置
         * @param {number} a1y 第一条线，点1 y 轴位置
         * @param {number} a2x 第一条线，点2 x 轴位置
         * @param {number} a2y 第一条线，点2 y 轴位置
         * @param {number} b1x 第二条线，点1 x 轴位置
         * @param {number} b1y 第二条线，点1 y 轴位置
         * @param {number} b2x 第二条线，点2 x 轴位置
         * @param {number} b2y 第二条线，点2 y 轴位置
         * @param segment 主要用于设置曲线，为直线时无需设置
         * @example
         * ht.Default.intersectionLineLine(0, 0, 0, 10, -5, 5, 5, 5, [1])
         * @returns {Point}
         */
        function intersectionLineLine(a1x: number, a1y: number, a2x: number, a2y: number, b1x: number, b1y: number, b2x: number, b2y: number, segment?: number[]): Point;

        /**
         * 切换 HT 视图组件的全屏显示状态
         * @param {any} view HT 视图组件，比如 ht.graph.GraphView, ht.widget.TreeView, ht.widget.BorderPane 等
         */
        function toggleFullscreen(view: any): void;

        /**
         * 传入一个颜色，获取灰化后的颜色
         * @param {string} color 颜色
         * @returns {string}
         */
        function toGrayColor(color: string): string;

        /**
         * 默认 debugTip 字体
         * @default '12px arial, sans-serif'
         * @type string
         */
        var debugTipLabelFont: string;

        /**
         * 默认 debugTip 文字颜色
         * @default #000
         * @type string
         */
        var debugTipLabelColor: string;

        /**
         * 默认 debugTip 背景颜色
         * @default #FFFFE0
         * @type string
         */
        var debugTipBackground: string;

        /**
         * 加载 js 文件
         * @param {Array} urls 
         * @param {Function} callback 回调 
         */
        function loadJS(urls: string[], callback: Function): void;

        /**
         * 类继承
         * @param {any} clazz 类
         * @param {Object} obj 被继承对象
         * @example
         * class a { }
         * ht.Default.extendClass(a, {b: '1'})
         */
        function extendClass(clazz: any, obj: Object): void;

        /**
         * 在父节点中追加子节点
         * @param {HTMLElement} parent 父节点
         * @param {HTMLElement} div 子节点
         * @param {boolean} position 子节点的 position 是否为 absolute
         */
        function appendChild(parent: HTMLElement, div: HTMLElement, position?: boolean): void;

        /**
         * 获取相对位置的坐标
         * @param position 相对位置： 1-55
         * @param rect 矩形区域
         * @param tarSize 目标检测区域大小
         * @returns {Point}
         */
        function getPosition(position: number, rect: Rect, tarSize?: number): Point;

        /**
         * 添加附加字体
         * @param {string} name 名称
         * @param {Array} fontList 附加字体列表 
         * @param {Function} callback 增加回调
         * @param {boolean} remove 是否移除同名字体
         */
        function addFontFace(name: string, fontList: Array<string>, callback?: Function, remove?: boolean): void;

        /**
         * 清空所有附加字体
         */
        function clearFontFace(): void;

        /**
         * 移除附加字体
         * @param {any} font 字体
         * @param {boolean} del 是否 delete
         * @example
         * ht.Default.removeFontFace(ht.Default.getFontFaceMap()['字体'], true)
         */
        function removeFontFace(font: any, del: boolean): void;

        /**
         * 获取添加的所有附加字体
         * @returns {Object}
         */
        function getFontFaceMap(): Object;

        /**
         * 处理附加字体加载完成，可重载
         */
        function handleFontFacesLoaded(): void;

        /**
         * 设置分辨率
         * @param ratio 
         */
        function setDevicePixelRatio(ratio: number): void;

        /**
         * 3d label 偏移距离, 可以重载控制 label 的偏移
         * @returns {number}
         */
        function getPosition3dGap(): number;

        /**
         * 获取内部所有方法
         * @returns {Object}
         */
        function getInternal(): Object;

        /**
         * 获取连线类型映射表
         * @returns {Object}
         */
        function getNodeRect(): Object;

        /**
         * 执行连接动作操作
         * @param view view 视图
         * @param node1 节点
         * @param node2 目标节点
         * @returns {boolean}
         */
        function doConnectAction(view: graph.GraphView, node1: Node, node2: Node): boolean;

        /**
         * 自定义图片加载，请求图片资源的时候，需要加请求头等可以重载该方法
         * @param url 图片地址
         * @param cb 
         */
        function convertImageSrc(url: string, cb: Function): void;

        /**
         * 发起获取资源的请求方法
         * @param xhr 
         * @param options 
         */
        function fetch(xhr: any, options: Object): void;

        /**
         * 获取批量信息对象
         * @returns {Object}
         */
        function getBatchInfoMap(): Object;

        /**
         * 根据批量名称设置批量数据信息
         * @param name 批量名称
         * @param info 批量信息
         * @example
         * ht.Default.setBatchInfo('firstBatch', {
                color: 'red',
                brightness: true,
                blend: true,
                alphaTest: 0.4,
            });
            */
        function setBatchInfoMap(name: string, info: Object): void;

        /**
         * 事件监听选项为 false
         * @default {Object} \{ passive: false, capture: false \}
         * @type Object
         */
        var eventListenerOptionsFalse: Object;

        /**
         * 事件监听选项为 true
         * @default {Object} \{ passive: true, capture: true \}
         * @type Object
         */
        var eventListenerOptionsTrue: Object;

        /**
         * 获取所有已注册的 shader 
         * @since 7.7.0
         * @returns {Object}
         */
        function getShaderMap(): Object;

        /**
         * 根据传入的名称获取 shader 
         * @since 7.7.0
         * @param {string} name 名称
         * @returns {string} 
         */
        function getShader(name: string): string;

        /**
         * 注册 shader
         * @param name 名称
         * @param url shaderPath Or ShaderContent
         * @param fs
         */
        function setShader(name: string, url: string, fs?: any): void;

        /**
         * 处理 shader 加载完成，可重载
         * @since 7.7.0
         * @param name 
         * @param resource 
         */
        function handleShaderLoaded(name: string, resource: any): void;

        /**
         * 处理 shader 加载失败，可重载
         * @since 7.7.0
         */
        function handleUnfoundShader(): void;

        /**
         * 获取所有已注册的 model
         * @since 7.7.0
         * @returns {Object}
         */
        function getModelMap(): Object;

        /**
         * 根据传入的名称获取 model 
         * @since 7.7.0
         * @param {string} name 名称
         * @returns {Object} 
         */
        function getModel(name: string): Object;

        /**
         * 注册 Model
         * @since 7.7.0
         * @param {string} name
         * @param {string} Obj
         * @example
         * // 注册示例
         * ht.Default.getModel('test', {
            model3d : true,    // 必须指定，以区分旧有 shape3d
            position : [ 0, 0, 0 ],
            scale : [1 , 1 ,1], 
            quaternion : [ 0, 0, 0, 1], // 旋转优先查找 quaternion 是否存在，不存在则使用 euler
            euler: [ 0, 0, 0, 'XYZ' ], // 优先级低于 quaternion，不存在 quaternion 时尝试查找 euler 作为旋转
            visible : true,
            // 也可以 mesh : 'assets/mesh/myMesh1.json',
            mesh : { ... },
            drawRange: [ 0, 100 ],   // 非必须，固定名，默认 [ 0, 顶点长度 ]，如果长度超过 2，则每 2 个数为一段 range 会直接进行多次绘制
            // 也可以 mat : 'assets/material/myMaterial.json'
            mat : { ... },
            // 指定 Mesh 不同部位使用不同的 mat，
            // 其中 start & count 代表了 drawRange，materialIndex 代表使用 prefab.mat[materialIndex] 材质
            // 注意此时 mat 必定为 Array 列表形态
            subMeshes : [ ... ],  
            instances : { ... },
            matDef : { ... }, // 非必要，缺省为空；该模型的材质的定义；上述的 mat 如果是非完整的 json 材质定义而是字符串，则会优先使用查找本 material 的 matDef，无法找到则尝试去公共库（包括加载）查找
            comps : [ ... ] // 孩子
        })
         */
        function setModel(name: string, Obj: Object): void;

        /**
         * 获取所有已注册的 Material
         * @since 7.7.0
         * @returns {Object}
         */
        function getMaterialMap(): Object;

        /**
         * 根据传入的名称获取 Material
         * @since 7.7.0
         * @returns {Object}
         */
        function getMaterial(name: string): Object;

        /**
         * 处理 Material 加载完成，可重载
         * @since 7.7.0
         */
        function handleMaterialLoaded(): void;

        /**
         * 处理 Material 加载失败，可重载
         * @since 7.7.0
         */
        function handleUnfoundMaterial(): void;

        /**
         * 获取所有已注册的 Mesh
         * @since 7.7.0
         * @returns {Object}
         */
        function getMeshMap(): Object;

        /**
         * 根据传入的名称获取 Mesh
         * @since 7.7.0
         * @param {string} name
         * @returns {Object}
         */
        function getMesh(name: string): Object;

        /**
         * 注册 Mesh
         * @since 7.7.0
         * @param {string} name 名称 
         * @param {Object} Obj 
         * @example
         * // 注册 mesh 示例
         * ht.Default.setMesh('test', {
                // vs -> aPosition
                // ns -> aNormal
                // uv -> aUv
                // 并非一定要 vs 、 ns，也可以自己定义任何名不需要 vs，取决于 shader
                // 比如 myvs， myns，myOtherPointAttr ...
                vs : [ 0, 0, 0, 1, 1, 1, 0.5, 0.5, 0.5 ],   
                ns : [ 0, 0, 0, 0, 0, 1 ... ], 
                uv : [ ... ],

                is : [ 0, 1,2,3 ... ],   // 非必须，固定名，作为indices顶点序
            })
         */
        function setMesh(name: string, Obj: Object): void;

        /**
         * 处理 Mesh 加载完成，可重载
         * @since 7.7.0
         */
        function handleMeshLoaded(): void;

        /**
         * 处理 Mesh 加载失败，可重载
         * @since 7.7.0
         */
        function handleUnfoundMesh(): void;

        /**
         * 获取模型上的动画数据
         * @since 7.7.0
         * @param {string} model 图标
         * @returns {Array<modelAnimations>}
         */
        function getShapeModelAnimations(model: string): Array<modelAnimations>;

        /**
         * 获取模型上所有动画名称集合
         * @since 7.7.0
         * @param {string} model 模型
         * @returns {Array<string>}
         */
        function getShapeModelAnimationNameList(model: string): Array<string>;

        /**
         * 根据名称获取模型上的动画数据
         * @since 7.7.0
         * @param {string} model 模型
         * @param {string} name 
         * @returns {modelAnimations}
         */
        function getShapeModelAnimation(model: string, name: string): modelAnimations;

        /**
         * 获取模型上默认动画的名称
         * @since 7.7.0
         * @param {string} model 模型
         * @returns {string}
         */
        function getShapeModelDefaultAnimationName(model: string): string;

        /**
         * 获得材质默认支持类型
         * @since 7.7.0
         * @returns {Object}
         */
        function getMaterialDefaultStyle(): Object;

        /**
         * 深度遍历工具函数
         * @param {Object} data 需要遍历的对象
         * @param {Function} preCallback 前置处理函数
         * @param {Function} postCallback 后置处理函数
         * @param {string} childrenKey 深度遍历的属性名称
         */
        function traverse(data: Object, preCallback?: Function, postCallback?: Function, childrenKey?: string): void;

        function checkLoadingImage(view: any): void;

        /**
         * 初始化 canvas 的 2d 上下文
         * @param canvas 
         * @param option 
         */
        function initContext(canvas: HTMLCanvasElement, option?: any): CanvasRenderingContext2D;
    }

    /**
     * 数学库
     */
    namespace Math {

        export class Box3 {
            /**
             * 创建一个以 min 和 max 为边界的三维包围盒
             * @param {Vector3} min 包围盒的下边界，默认值是 \{ x: -Infinity, y: -Infinity, z: -Infinity \}
             * @param {Vector3} max 包围盒的上边界，默认值是 \{ x: Infinity, y: Infinity, z: Infinity \}
             * @constructor
             */
            constructor(min?: Vector3, max?: Vector3);

            /**
             * 包围盒的上边界
             * @type Vector3 
             */
            max: Vector3;

            /**
             * 包围盒的下边界
             * @type Vector3 
             */
            min: Vector3;

            /**
             * 返回一个与该包围盒子有相同下边界 min 和上边界 max 的新包围盒
             * @returns {Box3}
             */
            clone(): Box3;

            /**
             * 将传入的 Box3 中的 min 和 max 拷贝到当前包围盒
             * @param {Box3} Box3 
             */
            copy(Box3: Box3): Box3;

            /**
             * 使用传入的矩阵 Matrix4 变换当前包围盒
             * @param {Matrix4} Matrix4 
             */
            applyMatrix4(Matrix4: Matrix4): Box3;

            /**
             * 扩展这个包围盒的边界使得 point 在包围盒内
             * @param {Vector3} point 
             */
            expandByPoint(point: Vector3): Box3;

            /**
             * 扩展这个包围盒的边界使得 Box3 在包围盒内
             * @param {Box3} Box3 
             */
            expandByBox(Box3: Box3): Box3;

            /**
             * 判断当前包围盒是否与传入包围盒 Box3 相交
             * @param {Box3} Box3 
             * @returns {boolean}
             */
            intersectsBox(Box3: Box3): boolean;

            /**
             * 判断当前包围盒是否包含 0 个顶点
             * @returns {boolean}
             */
            isEmpty(): boolean;

            /**
             * 清空当前包围盒
             */
            makeEmpty(): Box3;

            /**
             * 设置包围盒的上下边界
             * @param {Vector3} min 
             * @param {Vector3} max 
             */
            set(min: Vector3, max: Vector3): Box3;

            /**
             * 设置包围盒的上下边界使得数组 array 中的所有点的点都被包含在内
             * @param {Array} array 
             */
            setFromArray(array: Object[]): Box3;

            /**
             * 设置当前包围盒的上边界和下边界，以包含数组 points 中的所有点
             * @param {Array} points 
             */
            setFromPoints(points: Array<Object>): Box3;

            /**
             * 返回包围盒的中心点 Vector3
             * @since 7.7.0
             * @param {Vector3} point 
             */
            getCenter(point: Vector3): Vector3;

        }

        export class CubicBezier {
            /**
             * 创建一个贝塞尔曲线
             * @param {Vector2|Vector3} v1 起点
             * @param {Vector2|Vector3} v2 第一个控制点
             * @param {Vector2|Vector3} v3 第二个控制点
             * @param {Vector2|Vector3} v4 终点
             * @constructor
             */
            constructor(v1?: Vector2 | Vector3, v2?: Vector2 | Vector3, v3?: Vector2 | Vector3, v4?: Vector2 | Vector3);

            /**
             * 计算沿着贝塞尔曲线长度的百分比位置坐标
             * @param {number} alpha 在闭区间 [0，1] 中
             * @returns {Vector2|Vector3} 点位坐标
             */
            getPointAt(alpha: number): Vector2 | Vector3;

            /**
             * 重写 js 默认的 toString, 返回 ID
             */
            toString(): string;
        }

        export class Frustum {
            /**
             * 使用六个面来构建一个视锥体
             * @param {Plane} p0
             * @param {Plane} p1
             * @param {Plane} p2
             * @param {Plane} p3
             * @param {Plane} p4
             * @param {Plane} p5
             * @constructor
             */
            constructor(p0?: Plane, p1?: Plane, p2?: Plane, p3?: Plane, p4?: Plane, p5?: Plane);

            /**
             * 包含六个平面 planes 的数组
             * @type Array 
             */
            Array: number[];

            /**
             * 返回一个与当前视锥体有相同参数的视锥体
             * @returns {Frustum}
             */
            clone(): Frustum;

            /**
             * 将传入 Frustum 的属性拷贝到当前视锥体
             * @param {Frustum} Frustum
             */
            copy(Frustum: Frustum): Frustum;

            /**
             * 判断 point 是否在视锥体内
             * @param {Vector3} point 
             * @returns {boolean} 
             */
            containsPoint(point: Vector3): boolean;

            /**
             * 使用传入的平面设置当前视锥体
             * @param {Plane} p0
             * @param {Plane} p1
             * @param {Plane} p2
             * @param {Plane} p3
             * @param {Plane} p4
             * @param {Plane} p5
             */
            set(p0: Plane, p1: Plane, p2: Plane, p3: Plane, p4: Plane, p5: Plane): Frustum;

            /**
             * 判断 Box3 是否与视锥体相交
             * @param {Box3} Box3 
             * @returns {boolean} 
             */
            intersectsBox(Box3: Box3): boolean;

            /**
             * 判断 Sphere 是否与视锥体相交
             * @param {Sphere} Sphere 
             * @returns {boolean} 
             */
            intersectsSphere(Sphere: Sphere): boolean;

            /**
             * 判断 Object 的包围球是否与视锥体相交
             * @param {Object} Object 
             * @returns {boolean} 
             */
            intersectsObject(Object: Object): boolean;

            /**
             * Matrix4 用于设置 planes
             * @param {Matrix4} Matrix4 
             */
            setFromMatrix(Matrix4: Matrix4): Frustum;
        }

        /**
         * 二维矩阵
         * ｜ a c tx |
         * ｜ b d ty |
         */
        export class Matrix2d {
            a: number;
            b: number;
            c: number;
            d: number;
            tx: number;
            ty: number;

            /**
             * 2d matrix
             * @param r 
             * @param tx 
             * @param ty 
             * @param sx 
             * @param sy 
             */
            constructor(r?: number, tx?: number, ty?: number, sx?: number, sy?: number);

            /**
             * 设置矩阵信息
             * @param a 
             * @param b 
             * @param c 
             * @param d 
             * @param tx 
             * @param ty 
             * @returns {Matrix2d}
             */
            set(a: number, b: number, c: number, d: number, tx: number, ty: number): Matrix2d;

            /**
             * 将变换数据转换成矩阵数据
             * @param angle 
             * @param cx 
             * @param cy 
             * @param sx 
             * @param sy 
             */
            setFromTransform(angle: number, cx: number, cy: number, sx: number, sy: number): Matrix2d;

            /**
             * 在当前值基础上增加水平和垂直平移值
             * @param x 
             * @param y 
             * @returns {Matrix2d}
             */
            translate(x: number, y: number): Matrix2d;

            /**
             * 在当前值基础上增加缩放值
             * @param x 
             * @param y 
             * @returns {Matrix2d}
             */
            scale(x: number, y: number): Matrix2d;

            /**
             * 在当前值基础上设置旋转值
             * @param r 
             */
            rotate(r: number): any;

            /**
             * | a c tx |   | 1 0 x |
             * | b d ty |   | 0 1 y |
             * @param x 
             * @param y 
             */
            appendTranslate(x: number, y: number): Matrix2d;

            /**
             * | a c tx |   | x 0 0 |
             * | b d ty |   | 0 y 0 |
             * @param x 
             * @param y 
             */
            appendScale(x: number, y: number): Matrix2d;

            /**
             * | a c tx |   | cos -sin 0 |
             * | b d ty |   | sin  cos 0 |
             * @param x 
             * @param y 
             */
            appendRotate(angle: number): Matrix2d;

            /**
             * this = this. * mat;
             * @param mat 
             */
            append(mat: Matrix2d): Matrix2d;

            /**
             * this = mat * this;
             * @param mat 
             */
            prepend(mat: Matrix2d): Matrix2d;

            /**
             * this = mat * this;
             * @param mat 
             */
            transform(mat: Matrix2d): Matrix2d;

            /**
             * 创建一个相同的矩阵
             * @returns {Matrix2d} 新矩阵
             */
            clone(): Matrix2d;

            /**
             * 矩阵翻转
             * @returns {Matrix2d}
             */
            invert(): Matrix2d;

            /**
             * 矩阵应用到 point 上
             * | a c tx |   | x |
             * | b d ty |   | y |
             * @param point 
             * @param newPoint 
             */
            apply(point: Point | Vector2, newPoint?: Point | Vector2): Point;

            /**
             * 逆矩阵应用到 point 上
             * | a c tx |-1   | x |
             * | b d ty |     | y |
             * @param position 
             * @param newPositin 
             */
            applyInverse(point: Point, newPoint?: Point): Point;

            /**
             * | a c tx |   | x |
             * | b d ty |   | y |
             */
            tf(x: number | Point, y?: number): Point;

            /**
             * | a c tx |-1   | x |
             * | b d ty |     | y |
             */
            tfi(x: number | Point, y?: number): Point;

            /**
             * 将矩阵 Matrix2d 的元素复制到当前矩阵中
             * @param {Matrix2d} Matrix2d 
             */
            copy(Matrix2d: Matrix2d): Matrix2d;

            /**
             * 将当前矩阵重置为单位矩阵
             * @returns {Matrix2d} 
             */
            identity(): Matrix2d;

            /**
             * 使用列优先格式将此矩阵的元素写入数组中
             * @returns {Array} 
             */
            toArray(): number[];

            /**
             * 将矩阵转换成 3 * 3，并使用列优先格式将此矩阵的元素写入数组中
             * @returns {Array}
             * [ a, b, 0, c, d, 0, tx, ty, 1]
             */
            toArray9(): number[];

            /**
             * 使用列优先数组来设置当前矩阵
             * @param {Array} Array 矩阵列优先数组
             */
            fromArray(Array: Object[]): Matrix2d;

            /**
             * 将矩阵解析成 translate、rotation、scale 数据
             * @returns {Object} 
             * {
             *     translateX: number,
             *     translateY: number,
             *     rotation: number,
             *     scaleX: number,
             *     scaleY: number
             * }
             */
            decompose(): Object;

        }

        export class Matrix3 {

            /**
             * 创建并初始化一个三乘三的单位矩阵
             * @constructor
             */

            /**
             * 是否为 Matrix3
             * @default true
             * @type {boolean}
             */
            isMatrix3: boolean;

            /**
             * 返回矩阵列优先数组
             * @since 7.7.0
             * @returns {Array}
             */
            getElements(): number[];

            /**
             * 将传入的数值以行优先的格式设置给该矩阵
             * @param {number} n11
             * @param {number} n12
             * @param {number} n13
             * @param {number} n21
             * @param {number} n22
             * @param {number} n23
             * @param {number} n31
             * @param {number} n32
             * @param {number} n33
             */
            set(n11: number, n12: number, n13: number, n21: number, n22: number, n23: number, n31: number, n32: number, n33: number): Matrix3;

            /**
             * 将当前矩阵重置为单位矩阵
             * @returns {Matrix3} 
             */
            identity(): Matrix3;

            /**
             * 创建一个相同的矩阵
             * @returns {Matrix3}
             */
            clone(): Matrix3;

            /**
             * 将矩阵 Matrix3 的元素复制到当前矩阵中
             * @param {Matrix3} Matrix3 
             */
            copy(Matrix3: Matrix3): Matrix3;

            /**
             * 从矩阵 Matrix4 中， 设置当前矩阵为其中与位置相关的元素
             * @param {Matrix4} Matrix4 
             */
            setFromMatrix4(Matrix4: Matrix4): Matrix3;

            /**
             * 用这个矩阵乘以缓存属性 attribute 里的所有3d向量
             * @param {Vector3} attribute 表示三维向量缓存属性。
             */
            applyToBufferAttribute(attribute: Vector3): Vector3;

            /**
             * 将当前矩阵乘以矩阵 Matrix3
             * @param Matrix3 
             */
            multiply(Matrix3: Matrix3): Matrix3;

            /**
             * 将矩阵 Matrix3 乘以当前矩阵
             * @param {Matrix3} Matrix3 
             */
            premultiply(Matrix3: Matrix3): Matrix3;

            /**
             * 两个矩阵相乘
             * @param {Matrix3} Matrix3_one
             * @param {Matrix3} Matrix3_two
             */
            multiplyMatrices(Matrix3_one: Matrix3, Matrix3_two: Matrix3): Matrix3;

            /**
             * 当前矩阵所有的元素乘以该缩放值 scale
             * @param {Matrix3} Matrix3 
             */
            multiplyScalar(Matrix3: Matrix3): Matrix3;

            /**
             * 将当前矩阵设置为 Matrix4 矩阵的逆矩阵
             * @returns {Matrix3}
             */
            getInverse(): Matrix3;

            /**
             * 矩阵转置
             */
            transpose(): Matrix3;

            /**
             * 将这个矩阵设置为给定矩阵的正规矩阵normal matrix（左上角的3x3）。 正规矩阵是矩阵m的逆矩阵inverse 的转置transpose。
             * @param Matrix4 
             */
            getNormalMatrix(Matrix4: Matrix4): Matrix4;
            /**
             * 将当前矩阵的转置Transposes存入给定的数组array : Array但不改变当前矩阵， 并返回当前矩阵
             * @param Array 
             */
            transposeIntoArray(Array: Object[]): this;

            /**
             * 使用偏移，重复，旋转和中心点位置设置UV变换矩阵
             * @param tx x偏移量
             * @param ty y偏移量
             * @param sx x方向的重复比例
             * @param sy y方向的重复比例
             * @param rotation 旋转（弧度）
             * @param cx 旋转中心x
             * @param cy 旋转中心y
             */
            setUvTransform(tx: number, ty: number, sx: number, sy: number, rotation: number, cx: number, cy: number): any;

            /**
             * 在当前值基础上设置缩放值
             * @param {number} x 
             * @param {number} y 
             * @returns {Matrix3}
             */
            scale(x: number, y: number): Matrix3;

            /**
             * 在当前值基础上设置旋转值
             * @param r 
             */
            rotate(r: number): Matrix3;

            /**
             * 在当前值基础上增加水平和垂直平移值
             * @param x 
             * @param y 
             * @returns {Matrix3}
             */
            translate(x: number, y: number): Matrix3;

            /**
             * 当前矩阵和所传入 矩阵 是否相等
             * @param Matrix3 
             */
            equals(Matrix3: Matrix3): any;

            /**
             * 使用列优先数组来设置当前矩阵
             * @param {Array} Array 矩阵列优先数组
             * @param {number} offset 数组的偏移量，默认值为 0
             */
            fromArray(Array: Object[], offset?: number): Matrix3;

            /**
             * 返回矩阵列优先数组
             * @returns {Array<any>}
             */
            getElements(): Array<any>;

            /**
             * 使用列优先格式将此矩阵的元素写入数组中
             * @param {Array} array 用于存储矩阵元素的数组，如果未指定会创建一个新的数组
             * @param {number} offset 数组中元素的偏移量
             * @returns {Array} 
             */
            toArray(array?: Object[], offset?: number): number[];
        }

        export class Matrix4 {
            /**
             * 创建并初始化一个四乘四的单位矩阵
             * @constructor
             */

            /**
             * 是否为 Matrix4
             * @default true
             * @type {boolean}
             */
            isMatrix4: boolean;

            /**
             * 矩阵列优先数组
             * @type Array
             */
            el: number[];

            /**
             * 在当前值基础上增加缩放值
             * @param {number} x 
             * @param {number} y 
             * @returns {Matrix3}
             */
            scale(x: number, y: number): Matrix4;

            /**
             * 在当前值基础上设置旋转值
             * @since 7.7.0
             * @param r 
             */
            rotate(r: number): Matrix4;

            /**
             * 返回矩阵列优先数组
             * @returns {Array}
             */
            getElements(): number[];

            /**
             * 创建一个相同的矩阵
             * @returns {Matrix4}
             */
            clone(): Matrix4;

            /**
             * 设置当前矩阵为由位置、四元数和缩放组合变换的矩阵
             * @param {Vector3} position 位置
             * @param {Quaternion} quaternion 四元数
             * @param {Vector3} scale 缩放
             * @returns {Matrix4}
             */
            compose(position: Vector3, quaternion: Quaternion, scale: Vector3): Matrix4;

            /**
             * 将矩阵 Matrix4 的元素复制到当前矩阵中
             * @param {Matrix4} Matrix4 
             */
            copy(Matrix4: Matrix4): Matrix4;

            /**
             * 将当前矩阵分解到给定的平移、旋转和缩放分量中
             * @param {Vector3} position 位置
             * @param {Quaternion} quaternion 四元数
             * @param {Vector3} scale 缩放
             */
            decompose(position: Vector3, quaternion: Quaternion, scale: Vector3): Matrix4;

            /**
             * 返回当前矩阵的行列式
             * @returns {number} 行列式
             */
            determinant(): number;

            /**
             * 将矩阵 Matrix4 的旋转分量提取到当前矩阵中
             * @param {Matrix4} Matrix4 
             */
            extractRotation(Matrix4: Matrix4): Matrix4;

            /**
             * 使用列优先数组来设置当前矩阵
             * @param {Array} Array 矩阵列优先数组
             * @param {number} offset 数组的偏移量，默认值为 0
             */
            fromArray(Array: Object[], offset?: number): Matrix4;

            /**
             * 将当前矩阵设置为 Matrix4 矩阵的逆矩阵
             * @returns {Matrix4} 取逆的矩阵
             */
            getInverse(Matrix4: Matrix4): Matrix4;

            /**
             * 返回当前矩阵的位置分量
             * @returns {Vector3}
             */
            getPosition(): Vector3;

            /**
             * 设置当前矩阵的位置分量
             * @param {Vector3} position 位置
             */
            setPosition(position: Vector3): Matrix4;

            /**
             * 将当前矩阵重置为单位矩阵
             */
            identity(): Matrix4;

            /**
             * 构造一个旋转矩阵，从 eye 指向 center，由向量 up 定向
             * @param {Vector3} eye 摄像机
             * @param {Vector3} center 目标点
             * @param {Vector3} up 摄像机正上方向
             */
            lookAt(eye: Vector3, center: Vector3, up: Vector3): Matrix4;

            /**
             * 设置当前矩阵为围绕轴 axis 旋转 rotation 弧度
             * @param {Vector3} axis 旋转轴
             * @param {number} rotation 旋转量(弧度制)
             */
            makeRotationAxis(axis: Vector3, rotation: number): Matrix4;

            /**
             * 将传入的欧拉角转换为该矩阵的旋转分量, 矩阵的其余部分被设为单位矩阵
             * @param {Euler} Euler 欧拉角
             */
            makeRotationAxis(Euler: Euler): Matrix4;

            /**
             * 将这个矩阵的旋转分量设置为四元数指定的旋转, 矩阵的其余部分被设为单位矩阵
             * @param {Quaternion} Quaternion 四元数
             */
            makeRotationFromQuaternion(Quaternion: Quaternion): Matrix4;

            /**
             * 将当前矩阵乘以矩阵 Matrix4
             * @param {Matrix4} Matrix4 
             */
            multiply(Matrix4: Matrix4): Matrix4;

            /**
             * 设置当前矩阵为矩阵 a 乘以 矩阵 b
             * @param {Matrix4} a 
             * @param {Matrix4} b 
             */
            multiply(a: Matrix4, b: Matrix4): Matrix4;

            /**
             * 当前矩阵所有的元素乘以该缩放值 scale
             * @param {number} scale 
             */
            multiplyScalar(scale: number): Matrix4;

            /**
             * 将矩阵 Matrix4 乘以当前矩阵
             * @param {Matrix4} Matrix4 
             */
            premultiply(Matrix4: Matrix4): Matrix4;


            /**
             * 将该矩阵的列向量乘以对应向量 Vector3 的分量
             * @param {Vector3} Vector3 
             */
            scale(Vector3: Vector3): Matrix4;

            /**
             * 将传入的数值以行优先的格式设置给该矩阵
             * @param {number} n11
             * @param {number} n12
             * @param {number} n13
             * @param {number} n14
             * @param {number} n21
             * @param {number} n22
             * @param {number} n23
             * @param {number} n24
             * @param {number} n31
             * @param {number} n32
             * @param {number} n33
             * @param {number} n34
             * @param {number} n41
             * @param {number} n42
             * @param {number} n43
             * @param {number} n44
             */
            set(n11: number, n12: number, n13: number, n14: number, n21: number, n22: number, n23: number, n24: number, n31: number, n32: number, n33: number, n34: number, n41: number, n42: number, n43: number, n44: number): Matrix4;

            /**
             * 使用列优先格式将此矩阵的元素写入数组中
             * @param {Array} array 用于存储矩阵元素的数组，如果未指定会创建一个新的数组
             * @param {number} offset 数组中元素的偏移量
             * @returns {Array} 
             */
            toArray(array?: Object[], offset?: number): number[];

            /**
             * 将传入的欧拉角转换为该矩阵的旋转分量(左上角的3x3矩阵)。 矩阵的其余部分被设为单位矩阵。根据欧拉角euler的旋转顺序order，总共有六种可能的结果
             * @param euler 
             */
            makeRotationFromEuler(euler: Euler): this;

            /**
             * 设置当前矩阵为矩阵a x 矩阵b
             * @param a 
             * @param b 
             */
            multiplyMatrices(a: Matrix4, b: Matrix4): this;

            /**
             * 将给定矩阵Matrix4的旋转分量提取到该矩阵的旋转分量中
             * @param Matrix4
             */
            extractRotation(Matrix4: Matrix4): this;

            /**
             * 将给定矩阵 Matrix4 的平移分量拷贝到当前矩阵中
             * @param Matrix4 
             */
            copyPosition(Matrix4: Matrix4): this;

            /**
             * 如果矩阵 Matrix4 与当前矩阵所有对应元素相同则返回true
             * @param Matrix4 
             */
            equals(Matrix4: Matrix4): boolean;

            /**
             * 将该矩阵转置
             * @since 7.7.0
             */
            transpose(): this;

            /**
             * 矩阵翻转
             * @returns {Matrix4}
             */
            invert(): Matrix4

            composeFromArray(position?: number[], quaternion?: number[], scale?: number[]): Matrix4;
        }

        export class Plane {
            /**
             * 定义一个在三维空间中无限延伸的二维平面
             * @param {Vector3} normal 单位长度的平面法向量，默认值为 \{ x: 1, y: 0, z: 0 \}
             * @param {number} constant 原点到平面的有符号距离，默认值为 0
             * @constructor
             */
            constructor(normal?: Vector3, constant?: number);

            /**
             * 平面法向量
             * @type Vector3 
             */
            normal: Vector3;

            /**
             * 原点到平面的有符号距离
             * @type number 
             */
            constant: number[];

            /**
             * 返回一个与当前平面有相同 normal 和 constant 的平面
             * @returns {Plane}
             */
            clone(): Plane;

            /**
             * 返回一个共面点，通过原点的法向量在平面上投影算得
             * @param {Vector3} Vector3 结果会拷贝到该向量中
             * @returns {Vector3} 
             */
            coplanarPoint(Vector3: Vector3): Vector3;

            /**
             * 返回点 point 到平面的有符号距离
             * @param {Vector3} point 
             * @returns {number} 有符号距离
             */
            distanceToPoint(point: Vector3): number;

            /**
             * 返回球面 sphere 的边缘到平面的最短距离
             * @param {Sphere} Sphere 
             * @returns {number} 距离
             */
            distanceToSphere(Sphere: Sphere): number;

            /**
             * 判断两个平面是否相等
             * @param {Plane} Plane 
             * @returns {boolean} 
             */
            equals(Plane: Plane): boolean;

            /**
             * 判断当前平面是否与球体 Sphere 相交
             * @param {Sphere} Sphere 
             * @returns {boolean} 
             */
            intersectsSphere(Sphere: Sphere): boolean;

            /**
             * 法向量与常量求反
             */
            negate(): number;

            /**
             * 归一化法向量 normal ，并相应的调整常量 constant
             */
            normalize(): Plane;

            /**
             * 将一个点 point 投射到当前平面上
             * @param {Vector3} point 需要投射到当前平面的点
             * @param {Vector3} target 当前平面上离投射点最近的点，结果将会写入该向量中
             */
            projectPoint(point: Vector3, target?: Vector3): Vector3;

            /**
             * 设置平面法向量 normal 和常量 constant 属性值
             * @param {Vector3} normal 
             * @param {Vector3} constant 
             */
            set(normal: Vector3, constant: Vector3): Plane;

            /**
             * 设置平面法向量的 x, y, z 和常量 constant 属性值
             * @param {number} x 
             * @param {number} y
             * @param {number} z
             * @param {Vector3} constant 
             */
            setComponents(x: number, y: number, z: number, constant: Vector3): Plane;

            /**
             * 将当前平面设置为 a ,b , c 三个点确定的平面
             * @param {Vector3} a 
             * @param {Vector3} b 
             * @param {Vector3} c 
             */
            setFromCoplanarPoints(a: Vector3, b: Vector3, c: Vector3): Plane;

            /**
             * 通过平面上的一点以及法线确定原点到平面的最短距离
             * @param {Vector3} normal 平面单位法向量
             * @param {Vector3} point 平面上的点 
             * @returns {number} 距离
             */
            setFromNormalAndCoplanarPoint(normal: Vector3, point: Vector3): Plane;

            /**
             * 将平面平移给定向量大小
             * @param {Vector3} offset 平移量
             */
            translate(offset: Vector3): Plane;

        }

        export class Quaternion {
            /**
             * 创建并初始化一个四元数对象，使用 x、y、z 和 w 四个分量表示
             * @param {number} x 默认值 0
             * @param {number} y 默认值 0
             * @param {number} z 默认值 0
             * @param {number} w 默认值 1
             * @constructor
             */
            constructor(x?: number, y?: number, z?: number, w?: number);

            /**
             * 返回一个与当前四元数有相同 x、y、z 和 w 分量的四元数
             * @returns {Quaternion}
             */
            clone(): Quaternion;

            /**
             * 将传入的四元数的 x、y、z 和 w 分量拷贝到当前四元数
             * @param {Quaternion} Quaternion 
             */
            copy(Quaternion: Quaternion): Quaternion;

            /**
             * 返回当前四元数的旋转共轭
             */
            conjugate(): Quaternion;

            /**
             * 计算四元数 Quaternion 与当前四元数的点积
             * @param {Quaternion} Quaternion 
             * @returns {number} 
             */
            dot(Quaternion: Quaternion): number;

            /**
             * 根据传入数组设置当前四元数的 x、y、z 和 w 分量
             * @param {Array} Array
             * @param {number} offset 数组的偏移量，默认值为 0
             */
            fromArray(Array: Object[], offset?: number): Quaternion;

            /**
             * 反转当前四元数
             */
            inverse(): Quaternion;

            /**
             * 计算此四元数的直线长度，视为四维向量
             * @returns {number} 
             */
            length(): number;

            /**
             * 计算此四元数的直线长度平方，视为四维向量
             * @returns {number} 
             */
            lengthSq(): number;

            /**
             * 将当前四元数乘以 Quaternion
             * @param {Quaternion} Quaternion 
             */
            multiply(Quaternion: Quaternion): Quaternion;

            /**
             * 将当前四元数设置为 a 乘以 b
             * @param {Quaternion} a 
             * @param {Quaternion} b 
             */
            multiplyQuaternions(a: Quaternion, b: Quaternion): Quaternion;

            /**
             * 标准化当前四元数
             */
            normalize(): Quaternion;

            /**
             * 将 Quaternion 乘以当前四元数
             * @param {Quaternion} Quaternion 
             */
            premultiply(Quaternion: Quaternion): Quaternion;

            /**
             * 设置当前四元数的 x、y、z 和 w 分量
             * @param {number} x
             * @param {number} y
             * @param {number} z
             * @param {number} w
             */
            set(x: number, y: number, z: number, w: number): Quaternion;

            /**
             * 根据旋转轴和角度指定的旋转设置当前四元数
             * @param {Vector3} axis 旋转轴
             * @param {number} angle 旋转角度(弧度制)
             */
            setFromAxisAngle(axis: Vector3, angle: number): Quaternion;

            /**
             * 根据欧拉角指定的旋转角度设置当前四元数
             * @param {Euler} Euler 
             */
            setFromEuler(Euler: Euler): Quaternion;

            /**
             * 根据 Matrix4 的旋转分量设置当前四元数
             * @param {Matrix4} Matrix4 
             */
            setFromRotationMatrix(Matrix4: Matrix4): Quaternion;

            /**
             * 处理四元数之间的球形插值
             * @param {Quaternion} Quaternion 
             * @param {number} t 位于闭区间 [0，1] 中的插值因子
             */
            slerp(Quaternion: Quaternion, t: number): Quaternion;

            /**
             * 当前四元素和所传入 四元素 是否相等
             * @param {Quaternion} Quaternion 
             * @returns {boolean} 
             */
            equals(Quaternion: Quaternion): boolean;
        }

        export class Ray {
            /**
             * 根据一个原点和一个方向向量创建一条射线
             * @param {Vector3} origin 射线原点，默认值为 \{ x: 0, y: 0, z: 0 \}
             * @param {Vector3} direction 射线方向，默认值为 \{ x: 0, y: 0, z: 0 \}
             * @constructor
             */
            constructor(origin?: Vector3, direction?: Vector3);

            /**
             * 射线原点
             * @type Vector3 
             */
            origin: Vector3;

            /**
             * 射线方向
             * @type Vector3 
             */
            direction: Vector3;

            /**
             * 使用所传入的矩阵 Matrix4 来对射线进行变换
             * @param {Matrix4} Matrix4
             */
            applyMatrix4(Matrix4: Matrix4): Ray;

            /**
             * 获得当前射线上给定距离处的 Vector3
             * @param {number} distance
             * @param {Vector3} target 结果将复制到该向量中
             */
            at(distance: number, target: Vector3): Vector3;

            /**
             * 返回一个与当前射线有相同 origin 和 direction 的射线
             * @returns {Ray}
             */
            clone(): Ray;

            /**
             * 将传入的射线中的 origin 和 direction 拷贝到当前射线
             * @param {Ray} Ray 
             */
            copy(Ray: Ray): Ray;

            /**
             * 将当前射线与一个 Box3 相交，并返回交点，若没有交点将返回 null
             * @param {Box3} Box3 
             * @param {Vector3} target 结果将复制到该向量中
             */
            intersectBox(Box3: Box3, target: Vector3): Vector3;

            /**
             * 将当前射线与一个 Sphere 相交，并返回交点，若没有交点将返回 null
             * @param {Sphere} Sphere 
             * @param {Vector3} target 结果将复制到该向量中
             */
            intersectSphere(Sphere: Sphere, target: Vector3): Vector3;

            /**
             * 将当前射线与一个三角形相交，并返回交点，倘若没有交点将返回 null
             * @param {Vector3} a 向量a ,b ,c组成一个三角形
             * @param {Vector3} b
             * @param {Vector3} c
             * @param {boolean} cull 是否使用背面剔除
             * @param {Vector3} target 结果将复制到该向量中
             */
            intersectTriangle(a: Vector3, b: Vector3, c: Vector3, cull: boolean, target: Vector3): Vector3;

        }

        export class Sphere {
            /**
             * 根据球心和半径定义一个球
             * @param {Vector3} center 球心的位置，默认值为 \{ x: 0, y: 0, z: 0 \}
             * @param {number} radius 球的半径，默认值是0
             * @constructor
             */
            constructor(normal?: Vector3, constant?: number);

            /**
             * 球心的位置
             * @type Vector3 
             */
            center: Vector3;

            /**
             * 球的半径
             * @type number 
             */
            radius: number[];

            /**
             * 使用所传入的矩阵 Matrix4 来对球进行变换
             * @param {Matrix4} Matrix4
             */
            applyMatrix4(Matrix4: Matrix4): Sphere;

            /**
             * 若 point 在球外，则获取该点与球边缘最近的点，若 point 位于球中则获取 point
             * @param {Vector3} point 要检测的点
             * @param {Vector3} target 结果将复制到这个向量中
             */
            clampPoint(point: Vector3, target?: Vector3): Vector3;

            /**
             * 返回一个与当前球具有相同的 center 和 radius 的球
             * @returns {Sphere}
             */
            clone(): Sphere;

            /**
             * 判断球体中是否包含 point，包括球的表面
             * @param {Vector3} point 要检测的点
             * @returns {boolean} 
             */
            containsPoint(point: Vector3): boolean;

            /**
             * 将传入的球中的 center 和 radius 拷贝到当前球
             * @param {Sphere} Sphere 
             */
            copy(Sphere: Sphere): Sphere;

            /**
             * 返回球的边界到所传入的 point 的最近距离，若这个点在球内，则距离将为负值
             * @param {Vector3} point 
             * @returns {number} 
             */
            distanceToPoint(point: Vector3): number;

            /**
             * 判断球是否为空
             * @returns {boolean} 
             */
            empty(): boolean;

            /**
             * 判断两个球是否相等
             * @param {Sphere} Sphere 
             * @returns {boolean} 
             */
            equals(Sphere: Sphere): boolean;

            /**
             * 获取这个球的最小包围盒
             * @param {Box3} Box3 结果将复制到这个 Box3 中
             */
            getBoundingBox(Box3: Box3): Box3;

            /**
             * 判断当前球与所传入的 Box3 是否有交集
             * @param {Box3} Box3 
             * @returns {boolean}
             */
            intersectsBox(Box3: Box3): boolean;

            /**
             * 判断当前球与所传入的 Plane 是否有交集
             * @param {Plane} Plane 
             * @returns {boolean}
             */
            intersectsPlane(Plane: Plane): boolean;

            /**
             * 判断当前球与所传入的 Sphere 是否有交集
             * @param {Sphere} Sphere 
             * @returns {boolean}
             */
            intersectsSphere(Sphere: Sphere): boolean;

            /**
             * 设置当前球的 center 和 radius 属性
             * @param {Vector3} center 
             * @param {Vector3} radius 
             */
            set(center: Vector3, radius: Vector3): Sphere;

            /**
             * 计算一个 points 数组中的点的最小边界球。如果给定了 center，则 center 将被用作该球的球心
             * @param {Array} points 
             * @param {Vector3} center 
             */
            setFromPoints(points: Array<Object>, center?: Vector3): Sphere;

            /**
             * 使用传入的 offset 平移球心
             * @param {Vector3} offset 
             */
            translate(offset: Vector3): Sphere;

        }

        export class Triangle {
            /**
             * 创建一个由三个 Vector3 表示的三角形
             * @param {Vector3} a 默认值为 \{ x: 0, y: 0, z: 0 \}
             * @param {Vector3} b 默认值为 \{ x: 0, y: 0, z: 0 \}
             * @param {Vector3} c 默认值为 \{ x: 0, y: 0, z: 0 \}
             * @constructor
             */
            constructor(a?: Vector3, b?: Vector3, c?: Vector3);

            /**
             * 三角形的第一个角
             * @type Vector3 
             */
            a: Vector3;

            /**
             * 三角形的第二个角
             * @type Vector3 
             */
            b: Vector3;

            /**
             * 三角形的第三个角
             * @type Vector3 
             */
            c: Vector3;
        }

        export class Vector2 {
            /**
             * 创建一个二维向量
             * @param {number} x
             * @param {number} y
             * @constructor
             */
            constructor(x?: number | Object, y?: number);

            /**
             * @type number
             */
            x: number;

            /**
             * @type number
             */
            y: number;

            /**
             * x的别名
             * @type number
             */
            width: number;

            /**
             * y的别名
             * @type number
             */
            height: number;

            /**
             * 是否为 Vector2
             * @since 7.7.0
             * @default true
             * @type number
             */
            isVector2: boolean;

            /**
             * 返回一个新的 Vector2 ，与当前向量相同的 x 、y 相同
             * @returns {Vector2}
             */
            clone(): Vector2;

            /**
             * 将传入的向量 Vector2 和当前向量相加
             * @param {Vector2} Vector2 
             */
            add(Vector2: Vector2 | Point): Vector2;

            /**
             * 将传入的标量 scalar 和当前向量的 x 、y 相加
             * @param {number} scalar 
             */
            addScalar(scalar: number): Vector2;

            /**
             * 将所传入的 Vector2 与 scalar 相乘所得的乘积和当前向量相加
             * @param {Vector2} Vector2 
             * @param {number} scalar 
             */
            addScaledVector(Vector2: Vector2, scalar: number): Vector2;

            /**
             * 将当前向量设置为 a + b
             * @param {Vector2} a 
             * @param {Vector2} b 
             */
            addVectors(a: Vector2, b: Vector2): Vector2;

            /**
             * 计算该向量相对于 x 轴正方向的弧度角度
             * @returns {number} 角度(弧度制)
             */
            angle(): number;

            /**
             * 将所传入 Vector2 的 x、y 属性复制到当前向量
             * @param {Vector2} Vector2 
             */
            copy(Vector2: Vector2): Vector2;

            /**
             * 如果该向量的 x 值或 y 值大于限制范围内最大 x 值或 y 值，则该值将会被所对应的值取代。如果该向量的 x 值或 y 值小于限制范围内最小 x 值或 y 值，则该值将会被所对应的值取代
             * @param {Vector2} min x和y的最小值
             * @param {Vector2} max x和y的最大值
             */
            clamp(min: Vector2, max: Vector2): Vector2;

            /**
             * 如果向量长度大于最大值，则它将会被最大值所取代，如果向量长度小于最小值，则它将会被最小值所取代
             * @param {number} min 长度最小值
             * @param {number} max 长度最大值
             */
            clampLength(min: number, max: number): Vector2;

            /**
             * 如果该向量的 x 值或 y 值大于最大值，则它们将被最大值所取代，如果该向量的 x 值或 y 值小于最小值，则它们将被最小值所取代
             * @param {number} min 分量将被限制为的最小值
             * @param {number} max 分量将被限制为的最大值
             */
            clampScalar(min: number, max: number): Vector2;

            /**
             * 计算当前向量到所传入的 Vector2 间的距离
             * @param {Vector2} Vector2 
             * @returns {number} 距离
             */
            distanceTo(Vector2: Vector2): number;

            /**
             * 计算当前向量到所传入的 Vector2 间的距离的平方
             * @param {Vector2} Vector2 
             * @returns {number} 距离的平方
             */
            distanceToSquared(Vector2: Vector2): number;

            /**
             * 将当前向量除以向量 Vector2
             * @param {Vector2} Vector2 
             */
            divide(Vector2: Vector2): Vector2;

            /**
             * 将当前向量除以标量 scalar
             * @param {number} scalar 
             */
            divideScalar(scalar: number): Vector2;

            /**
             * 计算当前向量和所传入 Vector2 的点积
             * @param {Vector2} Vector2 
             * @returns {number} 点积
             */
            dot(Vector2: Vector2): number;

            /**
             * 当前向量和所传入 Vector2 是否相等
             * @param {Vector2} Vector2 
             * @returns {boolean} 
             */
            equals(Vector2: Vector2): boolean;

            /**
             * 设置向量中的 x 值为 Array[ offset + 0 ]，y 值为 Array[ offset + 1 ]
             * @param {Array} Array 
             * @param {number} offset 数组的偏移量，默认值为 0
             */
            fromArray(Array: Object[], offset?: number): Vector2;

            /**
             * 计算从 (0, 0) 到 (x, y) 的直线长度
             * @returns {number} 长度
             */
            length(): number;

            /**
             * 计算从 (0, 0) 到 (x, y) 的直线长度平方
             * @returns {number} 长度平方
             */
            lengthSq(): number;

            /**
             * 当前向量与传入的向量 Vector2 之间的线性插值，alpha 是沿着线的长度的百分比
             * @param {Vector2} Vector3
             * @param {number} alpha
             */
            lerp(Vector2: Vector2, alpha: number): Vector2;

            /**
             * 将当前向量设置为在 向量 a 和 b 之间进行线性插值的向量
             * @param {Vector2} a
             * @param {Vector2} b
             * @param {number} alpha
             */
            lerpVectors(a: Vector2, b: Vector2, alpha: number): Vector2;

            /**
             * 如果当前向量的 x 值、y 值小于所传入 Vector2 的 x 值、y 值， 则将其替换为对应的最大值
             * @param {Vector2} Vector2
             */
            max(Vector2: Vector2): Vector2;

            /**
             * 如果当前向量的 x 值、y 值大于所传入 Vector2 的 x 值、y 值， 则将其替换为对应的最小值
             * @param {Vector2} Vector2
             */
            min(Vector2: Vector2): Vector2;

            /**
             * 将当前向量与所传入的向量 Vector2 相乘
             * @param {Vector2} Vector2
             */
            multiply(Vector2: Vector2): Vector2;
            /**
             * 将当前向量与所传入的标量 scalar 相乘
             * @param {number} scalar
             */
            multiplyScalar(scalar: number): Vector2;

            /**
             * 将当前向量转换为单位向量
             */
            normalize(): Vector2;

            /**
             * 将向量围绕着 center 旋转 angle 弧度
             * @param {Vector2} center 被围绕旋转的点
             * @param {number} angle 旋转的角度(弧度制)
             */
            rotateAround(center: Vector2, angle: number): Vector2;

            /**
             * 设置当前向量的x、y 分量
             * @param {number} x
             * @param {number} y
             */
            set(x: number, y: number): Vector2;

            /**
             * 将当前向量设置为方向相同，但是长度为 length 的向量
             * @param {number} length
             */
            setLength(length: number): Vector2;

            /**
             * 将当前向量的 x、y 值同时设置为等于传入的 scalar
             * @param {number} scalar
             */
            setScalar(scalar: number): Vector2;

            /**
             * 将当前向量中的 x 值替换为 x
             * @param {number} x
             */
            setX(x: number): Vector2;

            /**
             * 将当前向量中的 y 值替换为 y
             * @param {number} y
             */
            setY(y: number): Vector2;

            /**
             * 当前向量减去向量 Vector2
             * @param {Vector2} Vector2
             */
            sub(Vector2: Vector2): Vector2;

            /**
             * 当前向量的 x、y 减去标量 scalar
             * @param {number} scalar
             */
            subScalar(scalar: number): Vector2;

            /**
             * 将当前向量设置为 a - b
             * @param {Vector2} a
             * @param {Vector2} b
             */
            subVectors(a: Vector2, b: Vector2): Vector2;

        }

        export class Vector3 {
            /**
             * 创建一个三维向量
             * @param x 
             * @param y 
             * @param z 
             */
            constructor(x?: number | Object, y?: number, z?: number);

            x: number;
            y: number;
            z: number;

            /**
             * 是否为 Vector3
             * @since 7.7.0
             * @default true
             * @type number
             */
            isVector3: boolean;

            /**
             * 返回一个新的 Vector3 ，与当前向量相同的 x 、y 和 z 相同
             * @returns {Vector3}
             */
            clone(): Vector3;

            /**
             * 将传入的向量 Vector3 和当前向量相加
             * @param {Vector3} Vector3 
             */
            add(Vector3: Vector3): Vector3;

            /**
             * 将传入的标量 scalar 和当前向量的 x 、y 和 z 相加
             * @param {number} scalar 
             */
            addScalar(scalar: number): Vector3;

            /**
             * 将所传入的 Vector3 与 scalar 相乘所得的乘积和当前向量相加
             * @param {Vector3} Vector3 
             * @param {number} scalar 
             */
            addScaledVector(Vector3: Vector3, scalar: number): Vector3;

            /**
             * 将当前向量设置为 a + b
             * @param {Vector3} a 
             * @param {Vector3} b 
             */
            addVectors(a: Vector3, b: Vector3): Vector3;

            /**
             * 返回该向量与向量 Vector3 之间的角度(弧度制)
             * @param {Vector3} Vector3 
             * @returns {number} 角度(弧度制)
             */
            angleTo(Vector3: Vector3): number;

            /**
             * 将轴和角度所指定的旋转应用到当前向量上
             * @param {Vector3} Vector3 旋转轴(需要归一化)
             * @param {number} rotation 旋转量(弧度制)
             */
            applyAxisAngle(Vector3: Vector3, rotation: number): Vector3;

            /**
             * 将欧拉变换应用到当前向量上
             * @param {Euler} Euler 欧拉角
             */
            applyEuler(Euler: Euler): Vector3;

            /**
             * 将当前向量乘以三阶矩阵 Matrix3
             * @param {Matrix3} Matrix3 
             */
            applyMatrix3(Matrix3: Matrix3): Vector3;

            /**
             * 将当前向量乘以四阶矩阵 Matrix4
             * @param {Matrix4} Matrix4 
             */
            applyMatrix4(Matrix4: Matrix4): Vector3;

            /**
             * 将 Quaternion 变换应用到当前向量 
             * @param {Quaternion} Quaternion 
             */
            applyQuaternion(Quaternion: Quaternion): Vector3;

            /**
             * 将所传入 Vector3 的 x、y 和 z 属性复制到当前向量
             * @param {Vector3} Vector3 
             */
            copy(Vector3: Vector3): Vector3;

            /**
             * 将当前向量设置为它本身与传入的 Vector3 的叉积
             * @param {Vector3} Vector3 
             */
            cross(Vector3: Vector3): Vector3;

            /**
             * 将当前向量设置为传入的向量 a 与 b 的叉积
             * @param {Vector3} a 
             * @param {Vector3} b 
             */
            crossVectors(a: Vector3, b: Vector3): Vector3;

            /**
             * 计算当前向量到所传入的 Vector3 间的距离
             * @param {Vector3} Vector3 
             * @returns {number} 距离
             */
            distanceTo(Vector3: Vector3): number;

            /**
             * 计算当前向量到所传入的 Vector3 间的距离平方
             * @param {Vector3} Vector3 
             * @returns {number} 距离平方
             */
            distanceToSquared(Vector3: number): number;

            /**
             * 将当前向量除以向量 Vector3
             * @param {Vector3} Vector3 
             */
            divide(Vector3: Vector3): Vector3;

            /**
             * 将当前向量设置为向量 a 除以 b 
             * @param {Vector3} a 
             * @param {Vector3} b 
             */
            divideVectors(a: Vector3, b: Vector3): Vector3;

            /**
             * 计算当前向量和所传入 Vector3 的点积
             * @param {Vector3} Vector3 
             */
            dot(Vector3: Vector3): number;

            /**
             * 当前向量和所传入 Vector3 是否相等
             * @param {Vector3} Vector3 
             * @returns {boolean} 
             */
            equals(Vector3: Vector3): boolean;

            /**
             * 设置向量中的 x 值为 Array[ offset + 0 ]，y 值为 Array[ offset + 1 ]， z 值为 Array[ offset + 2 ]
             * @param {Array} Array 
             * @param {number} offset 数组的偏移量，默认值为 0
             */
            fromArray(Array: number[], offset?: number): Vector3;

            /**
             * 计算从 (0, 0, 0) 到 (x, y, z) 的直线长度
             * @returns {number} 长度
             */
            length(): number;

            /**
             * 计算从 (0, 0, 0) 到 (x, y, z) 的直线长度平方
             * @returns {number} 长度平方
             */
            lengthSq(): number;

            /**
             * 当前向量与传入的向量 Vector3 之间的线性插值，alpha 是沿着线的长度的百分比
             * @param {Vector3} Vector3
             * @param {number} alpha
             */
            lerp(Vector3: Vector3, alpha: number): Vector3;

            /**
             * 将当前向量设置为在 向量 a 和 b 之间进行线性插值的向量
             * @param {Vector3} a
             * @param {Vector3} b
             * @param {number} alpha
             */
            lerpVectors(a: Vector3, b: Vector3, alpha: number): Vector3;

            /**
             * 计算当前向量的曼哈顿长度
             * @returns {number} 曼哈顿长度
             */
            manhattanLength(): number;

            /**
             * 如果当前向量的 x 值、y 值或 z 值小于所传入 Vector3 的 x 值、y 值或 z 值， 则将其替换为对应的最大值
             * @param {Vector3} Vector3
             */
            max(Vector3: Vector3): Vector3;

            /**
             * 如果当前向量的 x 值、y 值或 z 值大于所传入 Vector3 的 x 值、y 值或 z 值， 则将其替换为对应的最小值
             * @param {Vector3} Vector3
             */
            min(Vector3: Vector3): Vector3;

            /**
             * 将当前向量与所传入的向量 Vector3 相乘
             * @param {Vector3} Vector3
             */
            multiply(Vector3: Vector3): Vector3;

            /**
             * 将当前向量与所传入的标量 scalar 相乘
             * @param {number} scalar
             */
            multiplyScalar(scalar: number): Vector3;

            /**
             * 将当前向量设为向量 a 和 b 相乘的结果
             * @param {Vector3} a
             * @param {Vector3} b
             */
            multiplyVectors(a: Vector3, b: Vector3): Vector3;

            /**
             * 将当前向量取反
             */
            negate(): Vector3;

            /**
             * 将当前向量转换为单位向量
             */
            normalize(): Vector3;

            /**
             * 将当前向量设置为 normal 法线定义的平面的反射向量
             * @param {Vector3} normal
             */
            reflect(normal: Vector3): Vector3;

            /**
             * 设置当前向量的x、y 和 z 分量
             * @param {number} x
             * @param {number} y
             * @param {number} z
             */
            set(x: number, y: number, z: number): Vector3;

            /**
             * 从矩阵 Matrix4 由 index 指定的列中， 设置该向量的 x 值、y 值和 z 值
             * @param {Matrix4} Matrix4
             * @param {number} index
             */
            setFromMatrixColumn(Matrix4: Matrix4, index: number): Vector3;

            /**
             * 从矩阵（Matrix4 中， 设置当前向量为其中与位置相关的元素
             * @param {Matrix4} Matrix4
             */
            setFromMatrixPosition(Matrix4: Matrix4): Vector3;

            /**
             * 将当前向量设置为方向相同，但是长度为 length 的向量
             * @param {number} length
             */
            setLength(length: number): Vector3;

            /**
             * 将当前向量的 x、y 和 z 值同时设置为等于传入的 scalar
             * @param {number} scalar
             */
            setScalar(scalar: number): Vector3;

            /**
             * 将当前向量中的 x 值替换为 x
             * @param {number} x
             */
            setX(x: number): Vector3;

            /**
             * 将当前向量中的 y 值替换为 y
             * @param {number} y
             */
            setY(y: number): Vector3;

            /**
             * 将当前向量中的 z 值替换为 z
             * @param {number} z
             */
            setZ(z: number): Vector3;

            /**
             * 当前向量减去向量 Vector3
             * @param {Vector3} Vector3
             */
            sub(Vector3: Vector3): Vector3;

            /**
             * 当前向量的 x、y 和 z 减去标量 scalar
             * @param {number} scalar
             */
            subScalar(scalar: number): Vector3;

            /**
             * 将当前向量设置为 a - b
             * @param {Vector3} a
             * @param {Vector3} b
             */
            subVectors(a: Vector3, b: Vector3): Vector3;

            /**
             * 返回一个数组，或者将 x 、y 和 z 复制到所传入的 array 中
             * @param {Array} array 用于存储向量的数组，如果未指定会创建一个新的数组
             * @param {number} offset 数组中元素的偏移量
             * @returns {Array} 
             */
            toArray(array?: Object[], offset?: number): number[];

            /**
             * 通过传入的矩阵 Matrix4 变换当前向量的方向，并将结果进行归一化
             * @param {Matrix4} Matrix4 
             */
            transformDirection(Matrix4: Matrix4): Vector3;
        }

        export class Vector4 {
            /**
             * 创建一个四维向量
             * @param {number} x
             * @param {number} y
             * @param {number} z
             * @param {number} w
             * @constructor
             */
            constructor(x?: number, y?: number, z?: number, w?: number);

            /**
             * @type number
             */
            x: number[];

            /**
             * @type number
             */
            y: number[];

            /**
             * @type number
             */
            z: number[];

            /**
             * @type number
             */
            w: number[];

            /**
             * 返回一个新的 Vector4 ，与当前向量相同的 x 、y 、z 和 w 相同
             * @returns {Vector4}
             */
            clone(): Vector4;

            /**
             * 将传入的向量 Vector4 和当前向量相加
             * @param {Vector4} Vector4 
             */
            add(Vector4: Vector4): Vector4;

            /**
             * 将传入的标量 scalar 和当前向量的 x 、y 、z 和 w 相加
             * @param {number} scalar 
             */
            addScalar(scalar: number): Vector4;

            /**
             * 将所传入的 Vector4 与 scalar 相乘所得的乘积和当前向量相加
             * @param {Vector4} Vector4 
             * @param {number} scalar 
             */
            addScaledVector(Vector4: Vector4, scalar: number): Vector4;

            /**
             * 将当前向量设置为 a + b
             * @param {Vector4} a 
             * @param {Vector4} b 
             */
            addVectors(a: Vector4, b: Vector4): Vector4;

            /**
             * 将当前向量乘以四阶矩阵 Matrix4
             * @param {Matrix4} Matrix4 
             */
            applyMatrix4(Matrix4: Matrix4): Vector4;

            /**
             * 将所传入 Vector4 的 x 、y 、z 和 w 属性复制到当前向量
             * @param {Vector4} Vector4 
             */
            copy(Vector4: Vector4): Vector4;

            /**
             * 将当前向量除以标量 scalar
             * @param {number} scalar 
             */
            divideScalar(scalar: number): Vector4;

            /**
             * 计算当前向量和所传入 Vector4 的点积
             * @param {Vector4} Vector4 
             */
            dot(Vector4: Vector4): number;

            /**
             * 当前向量和所传入 Vector4 是否相等
             * @param {Vector4} Vector4 
             * @returns {boolean} 
             */
            equals(Vector4: Vector4): boolean;

            /**
             * 设置向量中的 x 值为 Array[ offset + 0 ]，y 值为 Array[ offset + 1 ]， z 值为 Array[ offset + 2 ]， w 值为 Array[ offset + 3 ]
             * @param {Array} Array 
             * @param {number} offset 数组的偏移量，默认值为 0
             */
            fromArray(Array: Object[], offset?: number): Vector4;

            /**
             * 计算从 (0, 0, 0, 0) 到 (x, y, z, w) 的直线长度
             * @returns {number} 长度
             */
            length(): number;

            /**
             * 计算从 (0, 0, 0, 0) 到 (x, y, z, w) 的直线长度平方
             * @returns {number} 长度平方
             */
            lengthSq(): number;

            /**
             * 当前向量与传入的向量 Vector4 之间的线性插值，alpha 是沿着线的长度的百分比
             * @param {Vector4} Vector4
             * @param {number} alpha
             */
            lerp(Vector4: Vector4, alpha: number): Vector4;

            /**
             * 将当前向量设置为在 向量 a 和 b 之间进行线性插值的向量
             * @param {Vector4} a
             * @param {Vector4} b
             * @param {number} alpha
             */
            lerpVectors(a: Vector4, b: Vector4, alpha: number): Vector4;

            /**
             * 计算当前向量的曼哈顿长度
             * @returns {number} 曼哈顿长度
             */
            manhattanLength(): number;

            /**
             * 如果当前向量的 x 值、y 值、z 值或 w 值小于所传入 Vector4 的 x 值、y 值、z 值或 w 值， 则将其替换为对应的最大值
             * @param {Vector4} Vector4
             */
            max(Vector4: Vector4): Vector4;

            /**
             * 如果当前向量的 x 值、y 值、z 值或 w 值大于所传入 Vector4 的 x 值、y 值、z 值或 w 值， 则将其替换为对应的最小值
             * @param {Vector4} Vector4
             */
            min(Vector4: Vector4): Vector4;

            /**
             * 将当前向量与所传入的标量 scalar 相乘
             * @param {number} scalar
             */
            multiplyScalar(scalar: number): Vector4;

            /**
             * 将当前向量取反
             */
            negate(): Vector4;

            /**
             * 将当前向量转换为单位向量
             */
            normalize(): Vector4;

            /**
             * 设置当前向量的x、y、z 和 w 分量
             * @param {number} x
             * @param {number} y
             * @param {number} z
             * @param {number} w
             */
            set(x: number, y: number, z: number, w: number): Vector4;

            /**
             * 将当前向量的x、y和z分量设置为四元数的轴， w分量设置为四元数的角度
             * @param {Quaternion} Quaternion
             */
            setAxisAngleFromQuaternion(Quaternion: Quaternion): Vector4;

            /**
             * 将当前向量的x、y和z设置为旋转轴，w为角度
             * @param {Matrix4} Matrix4
             */
            setAxisAngleFromRotationMatrix(Matrix4: Matrix4): Vector4;

            /**
             * 将当前向量设置为方向相同，但是长度为 length 的向量
             * @param {number} length
             */
            setLength(length: number): Vector4;

            /**
             * 将当前向量的 x、y、z 和 w 值同时设置为等于传入的 scalar
             * @param {number} scalar
             */
            setScalar(scalar: number): Vector4;

            /**
             * 若index为 0 则设置 x 值为 value，若index为 1 则设置 y 值为 value，若index为 2 则设置 z 值为 value，若index为 3 则设置 w 值为 value
             * @param {number} index
             * @param {number} value
             */
            setComponent(index: number, value: number): null;

            /**
             * 将当前向量中的 x 值替换为 x
             * @param {number} x
             */
            setX(x: number): Vector4;

            /**
             * 将当前向量中的 y 值替换为 y
             * @param {number} y
             */
            setY(y: number): Vector4;

            /**
             * 将当前向量中的 z 值替换为 z
             * @param {number} z
             */
            setZ(z: number): Vector4;

            /**
             * 将当前向量中的 w 值替换为 w
             * @param {number} w
             */
            setW(w: number): Vector4;

            /**
             * 当前向量减去向量 Vector4
             * @param {Vector4} Vector4
             */
            sub(Vector4: Vector4): Vector4;

            /**
             * 当前向量的 x、y、z 和 w 减去标量 scalar
             * @param {number} scalar
             */
            subScalar(scalar: number): Vector4;

            /**
             * 将当前向量设置为 a - b
             * @param {Vector4} a
             * @param {Vector4} b
             */
            subVectors(a: Vector4, b: Vector4): Vector4;

            /**
             * 返回一个数组，或者将 x 、y 、z 和 w 复制到所传入的 array 中
             * @param {Array} array 用于存储向量的数组，如果未指定会创建一个新的数组
             * @param {number} offset 数组中元素的偏移量
             * @returns {Array} 
             */
            toArray(array?: Object[], offset?: number): number[];

            /**
             * 将该向量 x、y、z 和 w 分量向上取整为最接近的整数
             */
            ceil(): Vector4;

            /**
             * 如果该向量的 x、y、z 和 w 值大于限制范围内最大 x、y、z 和 w 值，则该值将会被所对应的值取代。如果该向量的 x、y、z 和 w 值小于限制范围内最小 x、y、z 和 w 值，则该值将会被所对应的值取代
             * @param {Vector4} min x、y、z 和 w 的最小值
             * @param {Vector4} max x、y、z 和 w 的最大值
             */
            clamp(min: Vector4, max: Vector4): Vector4;

            /**
             * 如果向量长度大于最大值，则它将会被最大值所取代，如果向量长度小于最小值，则它将会被最小值所取代
             * @param {number} min 长度最小值
             * @param {number} max 长度最大值
             */
            clampLength(min: number, max: number): Vector4;

            /**
             * 如果该向量的 x、y、z 和 w 值大于最大值，则它们将被最大值所取代，如果该向量的 x、y、z 和 w 值小于最小值，则它们将被最小值所取代
             * @param {number} min 分量将被限制为的最小值
             * @param {number} max 分量将被限制为的最大值
             */
            clampScalar(min: number, max: number): Vector4;

            /**
             * 将该向量 x、y、z 和 w 分量向下取整为最接近的整数
             */
            floor(): Vector4;

            /**
             * 若index为 0 则返回 x 值，若index为 1 则返回 y 值，若index为 2 则返回 z 值，若index为 3 则返回 w 值
             * @param {number} index
             * @returns {number} 
             */
            getComponent(index: number): number;

            /**
             * 向量中的分量四舍五入取整为最接近的整数值
             */
            round(): Vector4;

            /**
             * 向量中的分量朝向 0 取整数
             */
            roundToZero(): Vector4;

        }

        export class Euler {
            x: number;
            y: number;
            z: number;
            order: 'XYZ' | 'YZX' | 'ZXY' | 'XZY' | 'YXZ' | 'ZYX';

            /**
             * 创建欧拉角
             * @param  x x 轴旋转弧度
             * @param  y y 轴旋转弧度
             * @param  z z 轴旋转弧度
             * @param  order 旋转顺序
             * @param  ReverseOrder 是否反转 order
             */
            constructor(x?: number, y?: number, z?: number, order?: 'XYZ' | 'YZX' | 'ZXY' | 'XZY' | 'YXZ' | 'ZYX', ReverseOrder?: boolean);

        }


        /**
         * 生成一个 uuid
         */
        export function generateUUID(): string;

        /**
         * 生成一个随机整数
         * @param min 当只有一个参数时，该参数为最大值，最小值按0计算
         * @param max 最大值 
         */
        export function randomInt(min: number, max?: number): number;

        /**
         * 生成一个随机浮点数
         * @param min 当只有一个参数时，该参数为最大值，最小值按0计算
         * @param max 最大值
         */
        export function randomFloat(min: number, max?: number): number;

        /**
         * 把传入的数组内容进行随机排序，并返回同一数组
         * @param arr 需要进行随机排序的数组
         * @param len 进行随机排序的数量，默认是传入数组的长度
         */
        export function randomArray(arr: any[], len?: number): any[];

        /**
         * 返回限制在 lower 和 upper 之间的值
         * @param number 被限制的值
         * @param lower 下限
         * @param upper 上限
         */
        export function clamp(number: number, lower: number, upper: number): number;

        /**
         * 生成一个自增长 id
         */
        export function generateIncreasingID(): number;

        /**
         * 比较两个浮点数值，来确定它们是否相等
         * @param value 用来比较的值
         * @param other 另一个用来比较的值
         * @param precision 精度，默认是 1e-8
         */
        export function fequal(value: number, other: number, precision?: number): boolean;

        /**
         * 判断一个数是否为 2 的 n 次方
         * @param number 正整数
         */
        export function isPOT(number: number): boolean;

        /**
         * 传入一个数值，返回该数值最接近的 2 的 n 次方的数值
         * @param number 数值
         */
        export function nearestPOT(number: number): number;

    }

}
/**
 * 动画选项
 */
declare interface AnimOption {
    /**
     * 周期 Time-Based 方式执行动画，优先高于 Frame-Based
     */
    duration?: number;
    /**
     * 帧数
     */
    frames?: number;
    /**
     * 执行间隔
     */
    interval?: number;
    /**
     * 缓动
     * @param t 数值
     */
    easing?: EasingFunc;
    /**
     * 结束回调
     */
    finishFunc?(): void;
    /**
     * 延迟执行时间
     */
    delay?: number;
    /**
     * 动画执行函数
     * @param v 通过easing(t)函数运算后的值
     * @param t 当前动画进行的进度[0~1]
     */
    action?(v: number, t: number): void;
}

/**
 * 动画实例
 */
declare interface AnimInstance extends AnimOption {
    /**
     * 暂停动画
     */
    pause(): void;
    /**
     * 恢复动画
     */
    resume(): void;
    /**
     * 动画是否暂停
     */
    isPaused(): boolean;
    /**
     * 停止动画，会执行 finishFunc
     */
    stop(): void;
    /**
     * 是否正在执行
     */
    isRunning(): boolean;
}
/**
 * flyTo 配置项
 */
declare interface FlyToOption {
    /**
     * 默认false，是否使用动画，可以设置为true或者false或者animation动画对象
     */
    animation?: AnimOption | boolean;
    /**
     * 新的场景center点
     */
    center?: Array<number>;
    /**
     * 眼睛处于目标的方向（相对目标，受到目标自身旋转影响），例如[0,1,5]在目标正面的斜向上
     */
    direction?: Array<number>;
    /**
     * 眼睛处于目标的方向（相对场景，不受目标旋转影响），例如[0,1,5]在目标所在位置的斜向上
     */
    worldDirection?: Array<number>;
    /**
     * 眼睛跟中心的固定距离, 若定义 ratio 属性，则优先使用 ratio
     */
    distance?: number;
    /**
     * 默认0.8，浮点类型，表示眼睛跟中心的距离动态计算（例如 0.8 表示眼睛在上述方向上动态计算距离以将目标包围盒的8个角全部适配到屏幕80%范围内）
     */
    ratio?: number;
}
/**
 * 缓动函数
 */
declare interface EasingFunc {
    (time: number): number;
}
declare interface Point {
    x: number;
    y: number;
    e?: number;
}
declare interface Point3d extends Point {
    z: number;
}
/**
 * 矩形区域
 */
declare interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}

declare interface HTInteractiveEvent {
    event: any;
    kind: string;
    data?: ht.Data;
    type?: string;
    part?: 'comp' | 'image' | 'data';
    view?: ht.graph.GraphView | ht.graph3d.Graph3dView
    comp?: any;
}

declare interface HTPropertyChangeEvent {
    data: any;
    property: string;
    oldValue: any;
    newValue: any;
}

/**
 * 调度任务对象
 */
declare interface ScheduleTask {
    /**
     * 间隔毫秒数，默认值为10
     */
    interval?: number;

    /**
     * 是否启用开关，默认为true
     */
    enabled?: boolean;

    /**
     * 调度开始之前的动作函数
     */
    beforeAction?: Function;

    /**
     * 间隔动作函数，对DataModel上的每个data节点都会执行一次action操作
     */
    action: Function;

    /**
     * 调度开始之后的动作函数
     */
    afterAction?: Function;
}

declare interface ConnectActionFunc {
    (gv: ht.graph.GraphView, source: ht.Node, target: ht.Node): void;
}

declare interface ConnectActionExtraInfo {
    visible?: Function;
    delete?: {
        action?: Function,
        visible?: Function
    };
}

declare interface Size2d {
    width: number;
    height: number;
}

declare interface fbxAnimParams {
    name: string,
    time: number,
    loop: string,
    speed: number,
    duration: number
}

declare interface modelAnimations {
    name: string;
    duration: number;
    sourceShortName: string;
    sources: Array<any>;
    tag: number;
    tracks: Array<any>;
}

declare interface modelAnimations {
    name: string;
    duration: number;
    sourceShortName: string;
    sources: Array<any>;
    tag: number;
    tracks: Array<any>;
}

declare interface deserializeParams {
    /**
     * 保持 Node id 不变
     */
    setId?: boolean,
    /**
     * 反序列化完成后的回调函数
     */
    finishFunc?: deserializeFinishFunc,
    /**
     * 只序列化节点
     */
    justDatas?: boolean,
    /**
     * 取消执行 onPreDeserialize 方法
     */
    disableOnPreDeserialize?: boolean,
    /**
     * 取消执行 init 方法
     */
    disableInit?: boolean,
    /**
     * 取消执行 onPostDeserialize 方法
     */
    disableOnPostDeserialize?: boolean,
    /**
     * 重置场景状态
     */
    reset?: boolean
}

declare interface deserializeFinishFunc {
    /** 
     * @param json 反序列化的 json 对象
     * @param dm 数据模型
     * @param view 拓扑视图对象
     * @param datas 反序列化的数据列表
     */
    (json?: Object, dm?: ht.DataModel, view?: ht.View, datas?: ht.List): void;
}

declare interface painter {
    /**  
     * 画布函数
     * @param g 2D 渲染上下文
     */
    (g: CanvasRenderingContext2D): void;
}
declare interface basePainterClass {
    /**
     * 画布函数
     */
    draw: painter;
}
