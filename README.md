# 镇雄骑行 · 一中到四中

[高中部出发](https://nanihaikeyidai.github.io/zhenxiong-ride/) · [初中部出发](https://nanihaikeyidai.github.io/zhenxiong-ride/?line=junior) · [下载单文件离线版](https://raw.githubusercontent.com/nanihaikeyidai/zhenxiong-ride/main/releases/Zhenxiong-Ride.html)

从云南昭通镇雄一中骑到镇雄四中。两个起点都能在开始页、暂停和到达界面切换。电脑建议使用开启硬件加速的 Chrome 或 Edge，手机建议横屏。

如果下载链接显示源码，可以在 [GitHub 文件页](https://github.com/nanihaikeyidai/zhenxiong-ride/blob/main/releases/Zhenxiong-Ride.html) 点击 **Download raw file**，保存为 `Zhenxiong-Ride.html` 后双击打开。地图、引擎和声音均已内置。

|一中起点|骑行方向|游戏里程|
|---|---|---:|
|高中部北侧，默认|校区旁支路 → 凤山路 → 南广路 → 文卫路|2,395.80 m|
|初中部南侧|五一路 → 文卫路|351.55 m|

终点设在镇雄县第四中学文卫路 119 号校区附近。校园一侧的朝向会随路线变化。两条线路从不同方向抵达同一段路。游戏自动沿预定路线转弯，玩家在骑行带内转向、压弯和调头。交叉路口的支路仅作景观，车辆与行人用于营造环境。最高 100 km/h 属于游戏设定。

## 操作

|操作|按键|
|---|---|
|出发、连续踏车、刹车|Enter、W、S|
|转向、俯身压弯|A / D、Shift|
|跳跃、空中转体|空格、X|
|巡航、调头、车铃|E、U、B|
|四种视角、环视、缩放|C、拖动、滚轮|
|路线图、隐藏仪表、全屏|G、I、F|
|时间、声音|T、M|
|指引、暂停、回起点|H、P、R|

自动光照按设备时钟对应的北京时间计算，日间固定 12:00，夜间固定 21:00。支持手机触控，建议横屏。地图下方的曲线显示路线相对高度。

## 地理和画面范围

- © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，[Geofabrik 云南省提取](https://download.geofabrik.de/asia/china/yunnan.html)。[本游戏地图数据库](./map/zhenxiong.json)中的 OSM 衍生数据按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。routes 中的 ways 和 roads 中的首列保留源路段编号，blocks 是简化建筑，extra 是推演楼群。
- 一中[高中部校区](https://www.openstreetmap.org/way/1443428029)与[初中部校区](https://www.openstreetmap.org/way/1143921095)参考校园轮廓，四中参考[学校资料](https://www.gx211.cn/school/schoolcontent7989.shtml)。[公开校园报道](https://www.thepaper.cn/newsDetail_forward_7827883)用于辨认题名石、教学楼颜色和门厅，未嵌入照片。
- 按 WGS84 经纬度投影至县城中心附近的局部米制坐标。中心线取自道路节点，向右偏移 4.8 m，弯道经平滑，按米重采样。骑行里程是平面游戏轨迹长度。校门位置为沿校区道路的估计点，非校园实测。
- 高度来自 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 的 Skadi N27E104，采样间距约 30 m。纵坡做平滑并限制到约 9.1%，道路周边地面配合场景展平。校舍、店铺、路宽、红色骑行带、行人、植被和车流均为程序化示意，不能当作实地导航或逐栋测绘。
- 本地 [Three.js 许可](./vendor/LICENSE-three.txt) 和[来源页](./credits.html)。复用已有骑行作品的 OpenAI Sound 环境音效、Web Audio 混音、人物与控制逻辑，镇雄版调整为山地车、镇雄骑行服、山城道路及校园场景。

## 本机运行

使用离线版，或在仓库根目录用 `python -m http.server 8794 --bind 127.0.0.1` 启动静态服务器，访问 http://127.0.0.1:8794/ 。可通过 [轻量版](https://nanihaikeyidai.github.io/zhenxiong-ride/?quality=lite) 减少渲染开销。

离线版 SHA-256 为 `c1542b0d5823cfad02e00e3382a35006e53dd527beec5c8b9806b2ea03e24619`。
