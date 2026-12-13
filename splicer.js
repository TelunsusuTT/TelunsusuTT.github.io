(() => {
  const clips = [
    {
      file: 'takeover', project: '美味的同事 · 吞食与接管', credit: '西山居 SEED 团队 Demo', duration: 7,
      detail: 'mechanisms.html#architecture',
      cues: [
        [0, '靠近同事', 'evidence/reel-0', '观察蝠鲼与同事的位置。我的目标筛选会检查距离与视线。'],
        [2.5, '进入吞食', 'mechanisms/contact', '同事被吞食后，我的控制逻辑让它退出工作、停止导航。'],
        [4.4, '能力交接', 'mechanisms/inherited', '画面随后给出能力反馈。技能奖励与工作归属由队友的模块承接。'],
      ],
    },
    {
      file: 'portal', project: '美味的同事 · 传送', credit: '西山居 SEED 团队 Demo', duration: 6,
      detail: 'mechanisms.html#ability',
      cues: [
        [0, '靠近端点', 'evidence/reel-3', '蓝色办公室里有一个传送端点，我用同一组编号配对入口与出口。'],
        [2.8, '进入传送区', 'mechanisms/approach', '我在角色移动前检查出口处的身体占位，包含宽翼的两个端点。'],
        [4, '抵达另一间办公室', 'mechanisms/arrival', '传送保留朝向与高度，移动组件在抵达后清零速度。'],
      ],
    },
    {
      file: 'fps-play', project: '第一人称原型 · 开火反馈', credit: '个人 Unity 项目', duration: 7,
      detail: 'studies.html#fps',
      cues: [
        [0.9, '抬枪瞄准', 'evidence/fps-aim', '我用相机中心的射线确定瞄准点，再让弹体从枪口朝该位置飞行。'],
        [3.17, '弹体命中', 'evidence/fps-hit', '枪口光在开火时响应。弹体碰到可受伤目标之后，准星才给出命中反馈。'],
        [5.81, '返回装填', 'evidence/fps-reload', '对照刚才的瞄准姿态，观察画面里的枪械切换到装填动作。'],
      ],
    },
    {
      file: 'board-play', project: '青铜推演 · 一步棋的结算', credit: '祖龙娱乐正式活动录像', duration: 3.1,
      detail: 'studies.html#bronze',
      cues: [
        [0.70, '横移前', 'evidence/board-01', '先看滑块旁边的空格。我的 Unity 白模逐格记录整块滑块的占位。'],
        [1.42, '填满一行', 'evidence/board-03', '横移填满空位后触发消行。白模用于验证每一步结算顺序。'],
        [1.90, '上方下落', 'evidence/board-05', '一行被消除后，上方方块失去支撑，落入腾出的空间。'],
        [2.22, '底部补行', 'evidence/board-06', '底部出现新行。我也参与了 UE4 和 UnLua 正式工程的玩法实现与测试。'],
      ],
    },
  ];
  const byId = id => document.getElementById(id);
  const video = byId('cutVideo');
  const still = byId('cutStill');
  const play = byId('cutPlay');
  const stillsButton = byId('cutStills');
  const note = byId('cutObservation');
  const status = byId('cutStatus');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const section = byId('film-section');
  const tabs = Array.from(document.querySelectorAll('[data-take]'));
  let clip, cueButtons, active = -1, visible = false, useStills = false;
  let wantsPlay = false, pendingSeek = null, generation = 0;

  function formatTime(seconds) {
    return '0:' + seconds.toFixed(1).padStart(4, '0');
  }
  function showCue(index) {
    if (index === active) return;
    active = index;
    const cue = clip.cues[index];
    cueButtons.forEach((button, i) => button.setAttribute('aria-current', String(i === index)));
    note.textContent = cue[3];
    if (useStills) {
      still.alt = clip.project + ' · ' + cue[1];
      still.src = 'media/' + cue[2] + '.jpg';
      byId('cutTime').textContent = formatTime(cue[0]);
    }
  }
  function load() {
    if (!video.hasAttribute('src')) {
      video.src = 'media/evidence/' + clip.file + '.mp4';
      video.load();
    }
  }
  function reconcile() {
    if (!section.open || !wantsPlay || !visible || document.hidden || useStills || document.querySelector('dialog[open]')) {
      video.pause();
      return;
    }
    load();
    const expected = generation;
    video.play().catch(error => {
      if (generation !== expected || error.name === 'AbortError' || video.error) return;
      wantsPlay = false;
      status.textContent = '点播放继续';
    });
  }
  function setStills(on, index = active) {
    useStills = on;
    still.hidden = !on;
    video.hidden = on;
    stillsButton.setAttribute('aria-pressed', String(on));
    if (on) {
      wantsPlay = false;
      video.pause();
      active = -1;
      showCue(Math.max(0, index));
      play.textContent = '播放循环';
      status.textContent = '选择时间点看静帧';
    } else {
      status.textContent = '';
    }
  }
  function freeze(index) {
    wantsPlay = false;
    video.pause();
    status.textContent = useStills ? '静帧' : '已定格';
    showCue(index);
    if (useStills) return;
    const time = clip.cues[index][0];
    if (!video.readyState) {
      pendingSeek = time;
      load();
    } else {
      video.currentTime = time;
    }
    byId('cutTime').textContent = formatTime(time);
  }
  function select(index) {
    generation++;
    clip = clips[index];
    video.pause();
    video.removeAttribute('src');
    video.load();
    pendingSeek = null;
    active = -1;
    byId('cutProject').textContent = clip.project;
    byId('cutCredit').textContent = clip.credit + ' · 选择时间点可定格';
    byId('cutCase').href = clip.detail;
    byId('cutTime').textContent = formatTime(0);
    play.textContent = '播放循环';
    status.textContent = '';
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(index === i)));
    const list = byId('cutCues');
    list.replaceChildren();
    cueButtons = clip.cues.map(([time, label], i) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.className = 'cue';
      button.type = 'button';
      const stamp = document.createElement('time');
      stamp.textContent = formatTime(time);
      button.append(stamp, label);
      button.addEventListener('click', () => freeze(i));
      item.append(button);
      list.append(item);
      return button;
    });
    video.removeAttribute('poster');
    if (visible) video.poster = 'media/' + clip.cues[0][2] + '.jpg';
    setStills(useStills, 0);
    showCue(0);
    reconcile();
  }
  play.addEventListener('click', () => {
    if (!video.paused && !useStills) {
      wantsPlay = false;
      video.pause();
      status.textContent = '已暂停';
      return;
    }
    if (video.error) {
      video.removeAttribute('src');
      video.load();
    }
    setStills(false);
    wantsPlay = true;
    // On narrow screens the controls can be visible just past the bottom of the video.
    visible = true;
    reconcile();
  });
  stillsButton.addEventListener('click', () => {
    if (!useStills) return setStills(true);
    setStills(false);
    freeze(active);
  });
  tabs.forEach((tab, i) => tab.addEventListener('click', () => select(i)));
  video.addEventListener('loadedmetadata', () => {
    if (pendingSeek !== null) {
      video.currentTime = pendingSeek;
      pendingSeek = null;
    }
  });
  video.addEventListener('timeupdate', () => {
    if (useStills || !video.readyState) return;
    const time = video.currentTime;
    let i = 0;
    while (i + 1 < clip.cues.length && clip.cues[i+1][0] <= time + 0.025) i++;
    showCue(i);
    byId('cutTime').textContent = formatTime(time) + ' / ' + formatTime(clip.duration);
  });
  video.addEventListener('playing', () => {
    play.textContent = '暂停循环';
    status.textContent = '循环播放中';
  });
  video.addEventListener('pause', () => { play.textContent = '播放循环'; });
  video.addEventListener('waiting', () => {
    if (wantsPlay && !useStills) status.textContent = '正在载入，可先看静帧';
  });
  video.addEventListener('error', () => {
    if (!video.hasAttribute('src')) return;
    setStills(true);
    status.textContent = '视频未载入，可切换静帧或重新播放';
  });
  select(0);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !video.hasAttribute('poster')) video.poster = 'media/' + clip.cues[0][2] + '.jpg';
      reconcile();
    }, {threshold: 0.08}).observe(byId('cutVideo').parentElement);
  } else {
    video.poster = 'media/' + clip.cues[0][2] + '.jpg';
  }
  section.addEventListener('toggle', () => {
    if (!section.open) wantsPlay = false;
    reconcile();
  });
  document.addEventListener('visibilitychange', reconcile);
  reduced.addEventListener('change', () => { if (reduced.matches) { wantsPlay = false; reconcile(); } });
  document.querySelectorAll('dialog').forEach(dialog => {
    new MutationObserver(reconcile).observe(dialog, {attributes:true, attributeFilter:['open']});
  });
})();
