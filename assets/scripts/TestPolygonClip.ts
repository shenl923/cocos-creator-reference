/**
 * 多边形裁切测试示例
 * 演示如何使用 PolygonClipMesh 组件
 */

import PolygonClipMesh from "./PolygonClipMesh";

const { ccclass, property } = cc._decorator;

@ccclass
export default class TestPolygonClip extends cc.Component {
    
    @property(cc.Node)
    meshNode: cc.Node = null;
    
    @property(cc.Texture2D)
    testTexture: cc.Texture2D = null;
    
    @property(cc.Label)
    shapeLabel: cc.Label = null;
    
    private polygonClipMesh: PolygonClipMesh = null;
    private currentShapeIndex: number = 0;
    
    // 预定义的形状
    private shapes = [
        { name: "六边形", type: "hexagon" },
        { name: "五角星", type: "star" },
        { name: "三角形", type: "triangle" },
        { name: "正方形", type: "square" },
        { name: "八边形", type: "octagon" },
        { name: "心形", type: "heart" },
        { name: "箭头", type: "arrow" },
        { name: "钻石", type: "diamond" }
    ];
    
    onLoad() {
        // 创建网格节点（如果没有指定）
        if (!this.meshNode) {
            this.meshNode = new cc.Node("PolygonMesh");
            this.meshNode.parent = this.node;
        }
        
        // 添加多边形裁切组件
        this.polygonClipMesh = this.meshNode.getComponent(PolygonClipMesh);
        if (!this.polygonClipMesh) {
            this.polygonClipMesh = this.meshNode.addComponent(PolygonClipMesh);
        }
        
        // 设置纹理
        if (this.testTexture) {
            this.polygonClipMesh.setTexture(this.testTexture);
        }
        
        // 创建UI按钮
        this.createUI();
        
        // 设置初始形状
        this.switchShape(0);
    }
    
    /**
     * 创建UI控制界面
     */
    createUI() {
        // 创建按钮容器
        const buttonContainer = new cc.Node("ButtonContainer");
        buttonContainer.parent = this.node;
        buttonContainer.y = -200;
        
        // 创建切换形状按钮
        this.createButton("上一个", buttonContainer, -150, () => {
            this.switchShape(-1);
        });
        
        this.createButton("下一个", buttonContainer, 150, () => {
            this.switchShape(1);
        });
        
        this.createButton("随机颜色", buttonContainer, 0, () => {
            this.randomTint();
        });
        
        // 创建调试开关
        const debugNode = new cc.Node("DebugToggle");
        debugNode.parent = this.node;
        debugNode.y = -250;
        
        const toggle = debugNode.addComponent(cc.Toggle);
        const background = new cc.Node("Background");
        background.parent = debugNode;
        const bgSprite = background.addComponent(cc.Sprite);
        bgSprite.type = cc.Sprite.Type.SLICED;
        bgSprite.sizeMode = cc.Sprite.SizeMode.CUSTOM;
        background.width = 40;
        background.height = 40;
        
        const checkmark = new cc.Node("Checkmark");
        checkmark.parent = background;
        const checkSprite = checkmark.addComponent(cc.Sprite);
        checkSprite.type = cc.Sprite.Type.SLICED;
        checkSprite.sizeMode = cc.Sprite.SizeMode.CUSTOM;
        checkmark.width = 30;
        checkmark.height = 30;
        
        toggle.isChecked = false;
        toggle.node.on('toggle', (toggle: cc.Toggle) => {
            this.polygonClipMesh.debugDraw = toggle.isChecked;
            this.polygonClipMesh.updateMesh();
        });
        
        // 添加标签
        const label = new cc.Node("Label");
        label.parent = debugNode;
        label.x = 60;
        const labelComp = label.addComponent(cc.Label);
        labelComp.string = "显示调试信息";
        labelComp.fontSize = 20;
        
        // 创建形状标签
        if (!this.shapeLabel) {
            const labelNode = new cc.Node("ShapeLabel");
            labelNode.parent = this.node;
            labelNode.y = 200;
            this.shapeLabel = labelNode.addComponent(cc.Label);
            this.shapeLabel.fontSize = 30;
        }
    }
    
    /**
     * 创建按钮
     */
    createButton(text: string, parent: cc.Node, x: number, callback: Function) {
        const button = new cc.Node(text);
        button.parent = parent;
        button.x = x;
        
        // 添加按钮组件
        const btn = button.addComponent(cc.Button);
        
        // 添加背景
        const bg = button.addComponent(cc.Sprite);
        bg.type = cc.Sprite.Type.SLICED;
        bg.sizeMode = cc.Sprite.SizeMode.CUSTOM;
        button.width = 120;
        button.height = 40;
        
        // 添加文字
        const label = new cc.Node("Label");
        label.parent = button;
        const labelComp = label.addComponent(cc.Label);
        labelComp.string = text;
        labelComp.fontSize = 20;
        labelComp.lineHeight = 40;
        
        // 设置点击事件
        btn.node.on('click', callback, this);
        
        return button;
    }
    
    /**
     * 切换形状
     */
    switchShape(direction: number) {
        if (direction === 0) {
            this.currentShapeIndex = 0;
        } else {
            this.currentShapeIndex += direction;
            if (this.currentShapeIndex < 0) {
                this.currentShapeIndex = this.shapes.length - 1;
            } else if (this.currentShapeIndex >= this.shapes.length) {
                this.currentShapeIndex = 0;
            }
        }
        
        const shape = this.shapes[this.currentShapeIndex];
        this.applyShape(shape.type);
        
        if (this.shapeLabel) {
            this.shapeLabel.string = shape.name;
        }
    }
    
    /**
     * 应用形状
     */
    applyShape(shapeType: string) {
        switch (shapeType) {
            case "hexagon":
                this.polygonClipMesh.createRegularPolygon(6, 150);
                break;
                
            case "star":
                this.polygonClipMesh.createStar(5, 150, 60);
                break;
                
            case "triangle":
                this.polygonClipMesh.createRegularPolygon(3, 150);
                break;
                
            case "square":
                this.polygonClipMesh.createRegularPolygon(4, 150);
                break;
                
            case "octagon":
                this.polygonClipMesh.createRegularPolygon(8, 150);
                break;
                
            case "heart":
                this.polygonClipMesh.createHeart(150);
                break;
                
            case "arrow":
                this.createArrowShape();
                break;
                
            case "diamond":
                this.createDiamondShape();
                break;
        }
    }
    
    /**
     * 创建箭头形状
     */
    createArrowShape() {
        const points = [
            cc.v2(0, 150),      // 顶点
            cc.v2(100, 50),     // 右上
            cc.v2(50, 50),      // 右中上
            cc.v2(50, -150),    // 右下
            cc.v2(-50, -150),   // 左下
            cc.v2(-50, 50),     // 左中上
            cc.v2(-100, 50)     // 左上
        ];
        this.polygonClipMesh.setPolygonPoints(points);
    }
    
    /**
     * 创建钻石形状
     */
    createDiamondShape() {
        const points = [
            cc.v2(0, 150),      // 顶点
            cc.v2(100, 50),     // 右上
            cc.v2(80, -50),     // 右下
            cc.v2(0, -120),     // 底点
            cc.v2(-80, -50),    // 左下
            cc.v2(-100, 50)     // 左上
        ];
        this.polygonClipMesh.setPolygonPoints(points);
    }
    
    /**
     * 随机染色
     */
    randomTint() {
        if (!this.polygonClipMesh.customMaterial) {
            console.warn("需要先设置自定义材质");
            return;
        }
        
        const r = Math.random();
        const g = Math.random();
        const b = Math.random();
        
        const material = this.polygonClipMesh.customMaterial;
        material.setProperty('tintColor', cc.v4(r, g, b, 1));
    }
    
    /**
     * 动画演示
     */
    startAnimation() {
        // 旋转动画
        this.meshNode.runAction(
            cc.repeatForever(
                cc.rotateBy(3, 360)
            )
        );
    }
    
    /**
     * 停止动画
     */
    stopAnimation() {
        this.meshNode.stopAllActions();
        this.meshNode.angle = 0;
    }
    
    start() {
        // 开始旋转动画
        this.startAnimation();
    }
    
    /**
     * 从编辑器设置自定义多边形
     * 可以在编辑器中直接设置顶点
     */
    setCustomPolygon() {
        // 示例：创建一个不规则多边形
        const customPoints = [
            cc.v2(-120, 100),
            cc.v2(0, 150),
            cc.v2(120, 80),
            cc.v2(150, -50),
            cc.v2(50, -120),
            cc.v2(-80, -100),
            cc.v2(-150, 0)
        ];
        
        this.polygonClipMesh.setPolygonPoints(customPoints);
    }
    
    /**
     * 响应式调整大小
     */
    adjustSize(scale: number) {
        const currentPoints = this.polygonClipMesh.polygonPoints;
        const scaledPoints = currentPoints.map(p => cc.v2(p.x * scale, p.y * scale));
        this.polygonClipMesh.setPolygonPoints(scaledPoints);
    }
    
    onDestroy() {
        this.stopAnimation();
    }
}