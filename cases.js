const works = [
  {
    id:'coworkers', title:'美味的同事', en:'Delicious Coworkers', type:'团队游戏', date:'2026.07–08', role:'西山居 SEED · 游戏开发实习生',
    intro:'在水下办公室，玩家扮演一只宽翼蝠鲼。吃掉同事可以获得它的能力，也会接手它的工作。',
    method:'我从零搭建玩家与同事的角色控制，实现同事导航、传送与爆破技能，并把水下光照效果接入相机后处理。',
    observation:'测试时，蝠鲼的翼尖很容易卡在墙边。我把日常碰撞交给角色控制器，按实际位移更新速度，让角色能沿墙滑过。传送落点则单独检查整个身体的占位。',
    credit:'四名策划与三名程序合作，三周完成 Windows Demo。画面来自团队实机录像。',
    tech:'Unity / C# / NavMesh'
  },
  {
    id:'fps', title:'第一人称原型', en:'First-person prototype', type:'独立游戏原型', date:'2026.02–04', role:'个人项目 · 独立开发',
    intro:'我用一个小型第一人称原型，研究玩家怎样分清“已经开火”和“确实命中”这两种反馈。',
    method:'我实现了移动、瞄准、弹道、敌人感知与追击。准星决定目标位置，实体弹从枪口出发，开火与命中分别触发视觉反馈。',
    observation:'玩家在移动时能看到准星展开。按下开火键会触发枪口效果，弹体接触可受伤目标后才显示命中标记。子弹和特效通过对象池复用。',
    credit:'玩法、AI 与反馈由我开发。场景使用第三方美术资源，包括 Infima Games 的 Low Poly Shooter Pack – Free Sample。',
    tech:'Unity / C# / Rigidbody'
  },
  {
    id:'bronze', title:'青铜推演', en:'Bronze Puzzle', type:'商业游戏活动', date:'2024.07–08', role:'祖龙娱乐 · 游戏开发实习生',
    intro:'《龙族：卡塞尔之门》的限时活动。玩家横移滑块，让上方方块下落，填满一行后触发消除。',
    method:'我在 Unity 中实现了 9 × 9 棋盘白模，验证横移、支撑、下落、满行消除与补行。随后在 UE4 与 UnLua 工程中参与玩法逻辑和测试。',
    observation:'横移结束后，要先算出哪些滑块失去支撑，再决定消除与补行。白模让策划、美术和程序能一起逐步检查棋盘变化。',
    credit:'画面来自正式活动录像。我负责原型，并参与正式工程的实现与测试。',
    tech:'Unity / UE4 / UnLua'
  },
  {
    id:'ray', title:'GPU 光线追踪', en:'GPU ray tracing', type:'图形学课程作品', date:'Imperial College London', role:'计算机图形学 · 课程作业',
    intro:'同一个场景里，镜面、彩色物体与棋盘地面怎样互相映照？这是我在图形学课程里完成的 GPU 光线追踪场景。',
    method:'在课程提供的 ShaderLab 框架中，我用 GLSL 编写求交和着色逻辑，在同一张结果图中呈现遮挡、阴影与反射。',
    observation:'观察地面和墙面，可以同时看到物体的直接成像与反射。结果图把不同材质和光照放在同一视角下，便于检查。',
    credit:'帝国理工学院图形学课程作业。展示图为项目渲染输出。',
    tech:'GLSL / ShaderLab / GPU'
  },
  {
    id:'research', title:'单图三维重建', en:'Single-image 3D', type:'硕士个人研究', date:'2026.09', role:'帝国理工学院 · MSc Computing',
    intro:'一张图里看不见物体的背面。我研究如何从单张输入生成带纹理的三维资产，并检查它在不同视角下保留了哪些细节。',
    method:'我用显式网格连接 TRELLIS.2 的几何生成与 MV-Adapter 的六视图外观生成，把颜色投影并融合到 UV 纹理，再用固定相机比较结果。',
    observation:'在相同视角下，体素重网格让人鱼背部的部分发束更连贯，也让花朵的一些薄瓣变厚、边缘合并。这两件资产展示了同一处理带来的不同取舍。',
    credit:'输入素材来自 TRELLIS.2 项目图库。模型图为个人硕士项目管线的渲染结果。',
    tech:'TRELLIS.2 / MV-Adapter / Blender'
  }
];
