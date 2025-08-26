# Cocos Creator 2.4.11 多边形裁切纹理实现

本项目演示了如何在 Cocos Creator 2.4.11 中使用 Mesh 实现多边形裁切纹理的功能。支持任意多边形形状的纹理裁切，包括凸多边形和凹多边形。

## 功能特点

- ✅ 支持任意多边形形状裁切
- ✅ 支持凸多边形和凹多边形
- ✅ 动态生成 Mesh 网格
- ✅ 自动三角剖分（耳切法）
- ✅ 支持纹理 UV 映射
- ✅ 内置多种预设形状（六边形、星形、心形等）
- ✅ 调试模式显示顶点和三角剖分
- ✅ 支持动态修改顶点
- ✅ 支持材质染色

## 项目结构

```
assets/
├── scripts/
│   ├── PolygonClipMesh.ts      # 核心多边形裁切组件
│   └── TestPolygonClip.ts      # 测试示例脚本
├── materials/
│   ├── polygon-clip.effect     # 自定义着色器效果
│   └── polygon-clip.mtl        # 材质配置文件
```

## 快速开始

### 1. 基础使用

```typescript
// 创建节点并添加组件
const node = new cc.Node("PolygonMesh");
const polygonClip = node.addComponent(PolygonClipMesh);

// 设置纹理
polygonClip.setTexture(texture);

// 创建六边形
polygonClip.createRegularPolygon(6, 100);
```

### 2. 自定义多边形

```typescript
// 定义顶点数组
const points = [
    cc.v2(-100, 100),
    cc.v2(100, 100),
    cc.v2(150, 0),
    cc.v2(100, -100),
    cc.v2(-100, -100),
    cc.v2(-150, 0)
];

// 设置多边形顶点
polygonClip.setPolygonPoints(points);
```

### 3. 使用预设形状

```typescript
// 创建五角星
polygonClip.createStar(5, 150, 60);

// 创建心形
polygonClip.createHeart(100);

// 创建正多边形
polygonClip.createRegularPolygon(8, 120); // 八边形
```

## API 文档

### PolygonClipMesh 组件

#### 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| texture | cc.Texture2D | 要裁切的纹理 |
| polygonPoints | cc.Vec2[] | 多边形顶点数组 |
| customMaterial | cc.Material | 自定义材质（可选） |
| autoCenter | boolean | 是否自动居中多边形 |
| debugDraw | boolean | 是否显示调试信息 |

#### 方法

##### setPolygonPoints(points: cc.Vec2[])
设置多边形顶点。

```typescript
const points = [cc.v2(0, 100), cc.v2(100, -50), cc.v2(-100, -50)];
polygonClip.setPolygonPoints(points);
```

##### setTexture(texture: cc.Texture2D)
设置要显示的纹理。

```typescript
cc.resources.load("textures/image", cc.Texture2D, (err, texture) => {
    if (!err) {
        polygonClip.setTexture(texture);
    }
});
```

##### createRegularPolygon(sides: number, radius: number)
创建正多边形。

```typescript
polygonClip.createRegularPolygon(6, 150); // 创建半径150的六边形
```

##### createStar(points: number, outerRadius: number, innerRadius: number)
创建星形。

```typescript
polygonClip.createStar(5, 150, 60); // 创建五角星
```

##### createHeart(size: number)
创建心形。

```typescript
polygonClip.createHeart(100); // 创建大小为100的心形
```

##### updateMesh()
手动更新网格（通常在修改顶点后自动调用）。

## 使用示例

### 完整示例

```typescript
import PolygonClipMesh from "./PolygonClipMesh";

const { ccclass, property } = cc._decorator;

@ccclass
export default class MyScene extends cc.Component {
    
    @property(cc.Texture2D)
    myTexture: cc.Texture2D = null;
    
    onLoad() {
        // 创建多边形裁切节点
        const meshNode = new cc.Node("PolygonMesh");
        meshNode.parent = this.node;
        
        // 添加组件
        const polygonClip = meshNode.addComponent(PolygonClipMesh);
        
        // 设置纹理
        if (this.myTexture) {
            polygonClip.setTexture(this.myTexture);
        }
        
        // 创建六边形裁切
        polygonClip.createRegularPolygon(6, 150);
        
        // 开启调试模式查看三角剖分
        polygonClip.debugDraw = true;
        polygonClip.updateMesh();
    }
}
```

### 动态切换形状

```typescript
// 形状数组
const shapes = ["triangle", "square", "hexagon", "star"];
let currentIndex = 0;

// 切换形状函数
function switchShape() {
    const shape = shapes[currentIndex];
    
    switch(shape) {
        case "triangle":
            polygonClip.createRegularPolygon(3, 150);
            break;
        case "square":
            polygonClip.createRegularPolygon(4, 150);
            break;
        case "hexagon":
            polygonClip.createRegularPolygon(6, 150);
            break;
        case "star":
            polygonClip.createStar(5, 150, 60);
            break;
    }
    
    currentIndex = (currentIndex + 1) % shapes.length;
}
```

### 响应式调整大小

```typescript
// 根据屏幕大小调整
function adjustToScreen() {
    const size = cc.view.getVisibleSize();
    const scale = Math.min(size.width, size.height) / 1000;
    
    const points = polygonClip.polygonPoints;
    const scaledPoints = points.map(p => cc.v2(p.x * scale, p.y * scale));
    polygonClip.setPolygonPoints(scaledPoints);
}
```

## 技术实现说明

### 1. 网格生成
- 使用 `cc.Mesh` 动态创建网格
- 定义顶点格式包含位置、UV、颜色信息
- 根据多边形顶点生成对应的网格顶点

### 2. 三角剖分算法
- 凸多边形：使用扇形法（Fan Triangulation）
- 凹多边形：使用耳切法（Ear Clipping）
- 自动判断多边形类型并选择合适算法

### 3. UV 映射
- 根据顶点在包围盒中的相对位置计算 UV 坐标
- UV 坐标归一化到 [0, 1] 范围
- 保证纹理正确映射到多边形区域

### 4. 材质系统
- 支持使用内置材质或自定义材质
- 自定义着色器支持纹理采样和顶点变换
- 支持染色和透明度设置

## 性能优化建议

1. **顶点数量控制**
   - 建议多边形顶点数量控制在 30 个以内
   - 复杂形状可以简化顶点以提高性能

2. **网格缓存**
   - 相同形状的多边形可以复用网格数据
   - 避免频繁更新网格

3. **批处理优化**
   - 使用相同材质的多个多边形可以合批渲染
   - 尽量使用图集纹理

## 注意事项

1. **坐标系统**
   - 顶点坐标使用节点本地坐标系
   - autoCenter 开启时会自动居中多边形

2. **顶点顺序**
   - 顶点应按逆时针顺序排列
   - 错误的顶点顺序可能导致渲染异常

3. **材质设置**
   - 自定义材质需要支持顶点色和纹理采样
   - 材质会被克隆以避免影响其他对象

4. **内存管理**
   - 组件销毁时会自动清理 Mesh 资源
   - 切换场景前确保正确释放资源

## 扩展功能

### 1. 添加新的预设形状

```typescript
// 在 PolygonClipMesh 中添加新方法
createCustomShape() {
    const points = [
        // 定义你的形状顶点
    ];
    this.setPolygonPoints(points);
}
```

### 2. 支持渐变色

修改着色器支持顶点颜色插值：

```glsl
// 在片段着色器中
vec4 frag() {
    vec4 color = texture(texture, v_uv0);
    color *= v_color; // 应用顶点颜色
    return color;
}
```

### 3. 添加动画效果

```typescript
// 顶点动画
update(dt) {
    const time = cc.director.getTotalTime() / 1000;
    const points = this.originalPoints.map(p => {
        const offset = Math.sin(time + p.x * 0.01) * 10;
        return cc.v2(p.x, p.y + offset);
    });
    this.setPolygonPoints(points);
}
```

## 常见问题

### Q: 为什么纹理显示不正确？
A: 检查以下几点：
- 确保纹理已正确加载
- 检查 UV 坐标是否正确计算
- 确认材质设置正确

### Q: 凹多边形渲染异常？
A: 可能是三角剖分失败，尝试：
- 简化多边形顶点
- 确保顶点顺序正确（逆时针）
- 开启 debugDraw 查看三角剖分结果

### Q: 性能较差怎么办？
A: 优化建议：
- 减少顶点数量
- 避免每帧更新网格
- 使用对象池复用网格

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！

## 联系方式

如有问题或建议，请通过 GitHub Issues 联系。