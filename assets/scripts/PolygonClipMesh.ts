/**
 * 多边形裁切纹理组件
 * 使用 Mesh 实现任意多边形形状的纹理裁切
 * 支持 Cocos Creator 2.4.11
 */

const { ccclass, property } = cc._decorator;

@ccclass
export default class PolygonClipMesh extends cc.Component {
    
    @property(cc.Texture2D)
    texture: cc.Texture2D = null;
    
    @property([cc.Vec2])
    polygonPoints: cc.Vec2[] = [];
    
    @property(cc.Material)
    customMaterial: cc.Material = null;
    
    @property({
        tooltip: "是否自动居中多边形"
    })
    autoCenter: boolean = true;
    
    @property({
        tooltip: "是否显示顶点调试信息"
    })
    debugDraw: boolean = false;
    
    private _mesh: cc.Mesh = null;
    private _meshRenderer: cc.MeshRenderer = null;
    
    onLoad() {
        // 获取或添加 MeshRenderer 组件
        this._meshRenderer = this.node.getComponent(cc.MeshRenderer);
        if (!this._meshRenderer) {
            this._meshRenderer = this.node.addComponent(cc.MeshRenderer);
        }
        
        // 设置默认多边形（六边形）
        if (this.polygonPoints.length === 0) {
            this.setDefaultHexagon();
        }
    }
    
    start() {
        this.updateMesh();
    }
    
    /**
     * 设置默认六边形顶点
     */
    setDefaultHexagon() {
        const radius = 100;
        this.polygonPoints = [];
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI * 2 / 6) * i - Math.PI / 2;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            this.polygonPoints.push(cc.v2(x, y));
        }
    }
    
    /**
     * 设置多边形顶点
     * @param points 顶点数组
     */
    setPolygonPoints(points: cc.Vec2[]) {
        this.polygonPoints = points;
        this.updateMesh();
    }
    
    /**
     * 设置纹理
     * @param texture 纹理对象
     */
    setTexture(texture: cc.Texture2D) {
        this.texture = texture;
        this.updateMaterial();
    }
    
    /**
     * 更新网格
     */
    updateMesh() {
        if (!this._meshRenderer || this.polygonPoints.length < 3) {
            return;
        }
        
        // 创建网格数据
        const meshData = this.createMeshData();
        
        // 创建或更新 Mesh
        if (!this._mesh) {
            this._mesh = new cc.Mesh();
        }
        
        this._mesh.init(
            meshData.vfm,
            meshData.vertexCount,
            meshData.indices,
            meshData.primitiveType
        );
        
        // 设置网格到渲染器
        this._meshRenderer.mesh = this._mesh;
        
        // 更新材质
        this.updateMaterial();
        
        // 调试绘制
        if (this.debugDraw) {
            this.drawDebugInfo();
        }
    }
    
    /**
     * 创建网格数据
     */
    private createMeshData() {
        const points = this.autoCenter ? this.centerPolygon(this.polygonPoints) : this.polygonPoints;
        const vertexCount = points.length;
        
        // 定义顶点格式
        const gfx = cc.gfx;
        const vfm = new gfx.VertexFormat([
            { name: gfx.ATTR_POSITION, type: gfx.ATTR_TYPE_FLOAT32, num: 3 },
            { name: gfx.ATTR_UV0, type: gfx.ATTR_TYPE_FLOAT32, num: 2 },
            { name: gfx.ATTR_COLOR, type: gfx.ATTR_TYPE_UINT8, num: 4, normalize: true }
        ]);
        
        // 计算包围盒
        const bounds = this.calculateBounds(points);
        const width = bounds.max.x - bounds.min.x;
        const height = bounds.max.y - bounds.min.y;
        
        // 创建顶点数据
        const vertices = new Float32Array(vertexCount * 8); // 3 pos + 2 uv + 4 color (as float)
        
        for (let i = 0; i < vertexCount; i++) {
            const point = points[i];
            const idx = i * 8;
            
            // 位置
            vertices[idx] = point.x;
            vertices[idx + 1] = point.y;
            vertices[idx + 2] = 0;
            
            // UV 坐标（归一化到 0-1）
            vertices[idx + 3] = (point.x - bounds.min.x) / width;
            vertices[idx + 4] = (point.y - bounds.min.y) / height;
            
            // 颜色（白色）
            vertices[idx + 5] = 1;
            vertices[idx + 6] = 1;
            vertices[idx + 7] = 1;
        }
        
        // 创建索引数据（三角剖分）
        const indices = this.triangulate(points);
        
        // 设置 Mesh 数据
        const meshData = {
            vfm: vfm,
            vertexCount: vertexCount,
            vertices: vertices,
            indices: new Uint16Array(indices),
            primitiveType: gfx.PT_TRIANGLES
        };
        
        // 设置顶点缓冲
        this._mesh.setVertices(gfx.ATTR_POSITION, vertices.slice(0, vertexCount * 3));
        this._mesh.setVertices(gfx.ATTR_UV0, this.extractUVs(vertices, vertexCount));
        this._mesh.setVertices(gfx.ATTR_COLOR, this.extractColors(vertices, vertexCount));
        
        return meshData;
    }
    
    /**
     * 提取 UV 坐标
     */
    private extractUVs(vertices: Float32Array, vertexCount: number): Float32Array {
        const uvs = new Float32Array(vertexCount * 2);
        for (let i = 0; i < vertexCount; i++) {
            uvs[i * 2] = vertices[i * 8 + 3];
            uvs[i * 2 + 1] = vertices[i * 8 + 4];
        }
        return uvs;
    }
    
    /**
     * 提取颜色数据
     */
    private extractColors(vertices: Float32Array, vertexCount: number): Uint8Array {
        const colors = new Uint8Array(vertexCount * 4);
        for (let i = 0; i < vertexCount; i++) {
            colors[i * 4] = 255;     // R
            colors[i * 4 + 1] = 255; // G
            colors[i * 4 + 2] = 255; // B
            colors[i * 4 + 3] = 255; // A
        }
        return colors;
    }
    
    /**
     * 简单的三角剖分（扇形法）
     * 适用于凸多边形
     */
    private triangulate(points: cc.Vec2[]): number[] {
        const indices: number[] = [];
        const n = points.length;
        
        // 使用耳切法进行三角剖分
        if (this.isConvexPolygon(points)) {
            // 凸多边形使用简单扇形法
            for (let i = 1; i < n - 1; i++) {
                indices.push(0, i, i + 1);
            }
        } else {
            // 凹多边形使用耳切法
            const result = this.earCutTriangulation(points);
            indices.push(...result);
        }
        
        return indices;
    }
    
    /**
     * 判断是否为凸多边形
     */
    private isConvexPolygon(points: cc.Vec2[]): boolean {
        const n = points.length;
        let sign = 0;
        
        for (let i = 0; i < n; i++) {
            const p1 = points[i];
            const p2 = points[(i + 1) % n];
            const p3 = points[(i + 2) % n];
            
            const cross = (p2.x - p1.x) * (p3.y - p2.y) - (p2.y - p1.y) * (p3.x - p2.x);
            
            if (cross !== 0) {
                const currentSign = cross > 0 ? 1 : -1;
                if (sign === 0) {
                    sign = currentSign;
                } else if (sign !== currentSign) {
                    return false;
                }
            }
        }
        
        return true;
    }
    
    /**
     * 耳切法三角剖分（支持凹多边形）
     */
    private earCutTriangulation(points: cc.Vec2[]): number[] {
        const indices: number[] = [];
        const vertices = points.slice();
        const vertexIndices: number[] = [];
        
        for (let i = 0; i < vertices.length; i++) {
            vertexIndices.push(i);
        }
        
        let indexCount = vertices.length;
        let count = 2 * indexCount;
        
        while (indexCount > 2) {
            if ((count--) <= 0) {
                // 防止无限循环，使用简单扇形法作为后备
                console.warn("Ear cut triangulation failed, falling back to fan method");
                indices.length = 0;
                for (let i = 1; i < points.length - 1; i++) {
                    indices.push(0, i, i + 1);
                }
                return indices;
            }
            
            let isEar = false;
            
            for (let i = 0; i < indexCount; i++) {
                const i1 = i;
                const i2 = (i + 1) % indexCount;
                const i3 = (i + 2) % indexCount;
                
                const p1 = vertices[i1];
                const p2 = vertices[i2];
                const p3 = vertices[i3];
                
                // 检查是否为耳朵
                if (this.isEar(p1, p2, p3, vertices, i1, i2, i3, indexCount)) {
                    indices.push(vertexIndices[i1], vertexIndices[i2], vertexIndices[i3]);
                    
                    // 移除中间顶点
                    vertices.splice(i2, 1);
                    vertexIndices.splice(i2, 1);
                    indexCount--;
                    
                    isEar = true;
                    break;
                }
            }
            
            if (!isEar) {
                // 如果找不到耳朵，尝试反转顶点顺序
                vertices.reverse();
                vertexIndices.reverse();
            }
        }
        
        return indices;
    }
    
    /**
     * 检查三角形是否为耳朵
     */
    private isEar(p1: cc.Vec2, p2: cc.Vec2, p3: cc.Vec2, vertices: cc.Vec2[], 
                  i1: number, i2: number, i3: number, count: number): boolean {
        // 检查三角形方向
        const area = (p2.x - p1.x) * (p3.y - p1.y) - (p2.y - p1.y) * (p3.x - p1.x);
        if (area <= 0) return false;
        
        // 检查其他顶点是否在三角形内
        for (let i = 0; i < count; i++) {
            if (i === i1 || i === i2 || i === i3) continue;
            
            if (this.pointInTriangle(vertices[i], p1, p2, p3)) {
                return false;
            }
        }
        
        return true;
    }
    
    /**
     * 判断点是否在三角形内
     */
    private pointInTriangle(p: cc.Vec2, a: cc.Vec2, b: cc.Vec2, c: cc.Vec2): boolean {
        const sign = (p1: cc.Vec2, p2: cc.Vec2, p3: cc.Vec2) => {
            return (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
        };
        
        const d1 = sign(p, a, b);
        const d2 = sign(p, b, c);
        const d3 = sign(p, c, a);
        
        const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0);
        const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0);
        
        return !(hasNeg && hasPos);
    }
    
    /**
     * 居中多边形
     */
    private centerPolygon(points: cc.Vec2[]): cc.Vec2[] {
        if (points.length === 0) return [];
        
        // 计算中心点
        let centerX = 0, centerY = 0;
        for (const point of points) {
            centerX += point.x;
            centerY += point.y;
        }
        centerX /= points.length;
        centerY /= points.length;
        
        // 平移所有点
        return points.map(p => cc.v2(p.x - centerX, p.y - centerY));
    }
    
    /**
     * 计算包围盒
     */
    private calculateBounds(points: cc.Vec2[]) {
        if (points.length === 0) {
            return { min: cc.v2(0, 0), max: cc.v2(0, 0) };
        }
        
        let minX = points[0].x, minY = points[0].y;
        let maxX = points[0].x, maxY = points[0].y;
        
        for (const point of points) {
            minX = Math.min(minX, point.x);
            minY = Math.min(minY, point.y);
            maxX = Math.max(maxX, point.x);
            maxY = Math.max(maxY, point.y);
        }
        
        return {
            min: cc.v2(minX, minY),
            max: cc.v2(maxX, maxY)
        };
    }
    
    /**
     * 更新材质
     */
    private updateMaterial() {
        if (!this._meshRenderer) return;
        
        // 使用自定义材质或创建默认材质
        let material = this.customMaterial;
        
        if (!material) {
            // 使用内置的 unlit 材质
            material = cc.Material.getBuiltinMaterial('2d-sprite');
        }
        
        // 克隆材质以避免影响其他对象
        material = cc.Material.getInstantiatedMaterial(material, this);
        
        // 设置纹理
        if (this.texture) {
            material.setProperty('texture', this.texture);
        }
        
        // 应用材质
        this._meshRenderer.setMaterial(0, material);
    }
    
    /**
     * 绘制调试信息
     */
    private drawDebugInfo() {
        const graphics = this.getComponent(cc.Graphics) || this.node.addComponent(cc.Graphics);
        graphics.clear();
        
        if (this.polygonPoints.length === 0) return;
        
        const points = this.autoCenter ? this.centerPolygon(this.polygonPoints) : this.polygonPoints;
        
        // 绘制多边形轮廓
        graphics.strokeColor = cc.Color.GREEN;
        graphics.lineWidth = 2;
        
        graphics.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            graphics.lineTo(points[i].x, points[i].y);
        }
        graphics.close();
        graphics.stroke();
        
        // 绘制顶点
        graphics.fillColor = cc.Color.RED;
        for (const point of points) {
            graphics.circle(point.x, point.y, 5);
            graphics.fill();
        }
        
        // 绘制三角剖分线
        const indices = this.triangulate(points);
        graphics.strokeColor = cc.Color.YELLOW;
        graphics.lineWidth = 1;
        
        for (let i = 0; i < indices.length; i += 3) {
            const p1 = points[indices[i]];
            const p2 = points[indices[i + 1]];
            const p3 = points[indices[i + 2]];
            
            graphics.moveTo(p1.x, p1.y);
            graphics.lineTo(p2.x, p2.y);
            graphics.lineTo(p3.x, p3.y);
            graphics.close();
            graphics.stroke();
        }
    }
    
    /**
     * 创建规则多边形
     * @param sides 边数
     * @param radius 半径
     */
    createRegularPolygon(sides: number, radius: number = 100) {
        if (sides < 3) {
            console.error("多边形至少需要3条边");
            return;
        }
        
        this.polygonPoints = [];
        const angleStep = (Math.PI * 2) / sides;
        
        for (let i = 0; i < sides; i++) {
            const angle = angleStep * i - Math.PI / 2; // 从顶部开始
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            this.polygonPoints.push(cc.v2(x, y));
        }
        
        this.updateMesh();
    }
    
    /**
     * 创建星形
     * @param points 尖角数量
     * @param outerRadius 外半径
     * @param innerRadius 内半径
     */
    createStar(points: number = 5, outerRadius: number = 100, innerRadius: number = 40) {
        if (points < 3) {
            console.error("星形至少需要3个尖角");
            return;
        }
        
        this.polygonPoints = [];
        const angleStep = (Math.PI * 2) / (points * 2);
        
        for (let i = 0; i < points * 2; i++) {
            const angle = angleStep * i - Math.PI / 2;
            const radius = i % 2 === 0 ? outerRadius : innerRadius;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            this.polygonPoints.push(cc.v2(x, y));
        }
        
        this.updateMesh();
    }
    
    /**
     * 创建心形
     * @param size 大小
     */
    createHeart(size: number = 100) {
        this.polygonPoints = [];
        const steps = 30;
        
        for (let i = 0; i <= steps; i++) {
            const t = (i / steps) * Math.PI * 2;
            const x = size * (16 * Math.pow(Math.sin(t), 3)) / 16;
            const y = size * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
            this.polygonPoints.push(cc.v2(x, y));
        }
        
        this.updateMesh();
    }
    
    onDestroy() {
        if (this._mesh) {
            this._mesh.destroy();
            this._mesh = null;
        }
    }
}