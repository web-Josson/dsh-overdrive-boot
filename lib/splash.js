/* ============================================================================
 * dsh-overdrive-boot — 启动动画运行时
 * ----------------------------------------------------------------------------
 * 由 build/make_plugin.py 从 V14 成品 HTML 自动生成，**不要手改这个文件**。
 *
 * 播放的是一支 15.0 秒的"破甲 → 黑化 → 觉醒"，之后进入定版（呼吸/眨眼/粒子），
 * 停留 hold 毫秒再揭幕；全程可 SKIP / Esc。音效是 WebAudio 现场合成，
 * 第二爆是 1.416 秒的真实素材（lib/assets/boom.wav，采样级卡在 9.95s）。
 * ========================================================================== */
(function () {
  'use strict'

  var ROOT_ID = 'dsh-overdrive-root'
  var ODROUTE = '/dsh-overdrive'

  /* 默认配置：与 lib/index.js 的 DEFAULTS 保持一致（Host 为准，这里只是兜底） */
  var DEFAULTS = {
    enabled: true,
    mode: 'session',
    speed: 1,
    sound: true,
    volume: 1.0,
    voice: true,
    voiceRate: 1.02,
    voicePitch: 0.96,
    hold: 5600,
    allowSkip: true
  }

  function readCfg() {
    var out = {}, k
    for (k in DEFAULTS) out[k] = DEFAULTS[k]
    var raw = window.__DSH_OVERDRIVE__
    if (raw && typeof raw === 'object') {
      for (k in DEFAULTS) if (raw[k] !== undefined && raw[k] !== null) out[k] = raw[k]
    }
    return out
  }

  var C = readCfg()

  /* 三个可被设置页改的运行时量；函数体里直接读这三个变量 */
  var OD_SPEED = 1            /* 时间轴倍速 */
  var OD_VOICE_RATE = 1.02    /* 旁白语速 */
  var OD_VOICE_PITCH = 0.96   /* 旁白音调 */

  /* 调试/出图参数：?odt=9.95 定格到某秒、?odv=0.4 只调音量、?odp=1 自动播。
     正式运行时浏览器地址栏没有这些参数，行为不受影响。 */
  function ODQ(name) {
    try {
      var v = new URLSearchParams(location.search).get(name)
      if (v !== null && v !== '') return v
    } catch (e) { /* 非 http(s) 环境忽略 */ }
    try {
      var dbg = window.__DSH_OVERDRIVE_DEBUG__
      if (dbg && dbg[name] !== undefined) return String(dbg[name])
    } catch (e) { /* noop */ }
    return null
  }

  /* 第二爆素材地址：正式运行时走插件路由；预览页（file://）没有路由，用覆盖变量指到本地文件 */
  var OD_BOOM_URL = (function () {
    try { if (window.__DSH_OVERDRIVE_BOOM_URL__) return String(window.__DSH_OVERDRIVE_BOOM_URL__) } catch (e) {}
    return ODROUTE + '/asset/boom.wav'
  })()

  var ODROOT = document.getElementById(ROOT_ID)
  if (!ODROOT) {
    ODROOT = document.createElement('div')
    ODROOT.id = ROOT_ID
    document.body.appendChild(ODROOT)
  }

  /* 首屏兜底：脚本跑起来之前先把窗口盖成黑，避免闪一下主界面 */
  document.documentElement.classList.add('dob-lock')
  document.documentElement.style.overflow = 'hidden'
  if (document.body) document.body.style.overflow = 'hidden'

  window.__DSH_OVERDRIVE_LOADED__ = true

  var OD_HTML = "\n<div class=\"stage-wrap\">\n  <div class=\"stage\" id=\"stage\">\n\n    <div class=\"sky b\" id=\"skyB\"></div>\n    <div class=\"sky cb\" id=\"skyCB\"></div>\n    <div class=\"sky v\" id=\"skyV\"></div>\n    <div class=\"sky o\" id=\"skyO\"></div>\n    <div class=\"grade\" id=\"grade\"></div>\n    <div class=\"stars\" id=\"stars\"></div>\n    <div class=\"ray a\" id=\"rayA\"></div>\n    <div class=\"ray b\" id=\"rayB\"></div>\n    <div class=\"ray c\" id=\"rayC\"></div>\n    <div class=\"radar\" id=\"radar\"></div>\n    <div class=\"grid\" id=\"grid\"></div>\n    <div class=\"grid fine\" id=\"gridFine\"></div>\n    <div class=\"halo\" id=\"halo\"></div>\n    <div class=\"vignette\"></div>\n\n    <div class=\"spectrum left\" id=\"specL\"></div>\n    <div class=\"spectrum right\" id=\"specR\"></div>\n    <div class=\"dcol left\" id=\"dcolL\"></div>\n    <div class=\"dcol right\" id=\"dcolR\"></div>\n    <div class=\"dust\" id=\"dust\"></div>\n    <div class=\"fgdust\" id=\"fgdust\"></div>\n\n    <!-- ====== 统一坐标系主舞台 ====== -->\n    <div class=\"core\" id=\"core\">\n      <svg id=\"scene\" viewBox=\"0 0 1614 1460\" preserveAspectRatio=\"xMidYMid meet\" role=\"img\" aria-label=\"DSH 鲸鱼核心\">\n        <defs>\n          <clipPath id=\"clipBody\"><use href=\"#pBody\"/></clipPath>\n          <clipPath id=\"clipBelly\"><use href=\"#pBelly\"/></clipPath>\n          <clipPath id=\"clipEye\"><use href=\"#pEye\"/></clipPath>\n          <linearGradient id=\"gLid\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\">\n            <stop offset=\"0%\" stop-color=\"#141D2B\" stop-opacity=\".96\"/>\n            <stop offset=\"55%\" stop-color=\"#141D2B\" stop-opacity=\".78\"/>\n            <stop offset=\"100%\" stop-color=\"#141D2B\" stop-opacity=\"0\"/>\n          </linearGradient>\n          <radialGradient id=\"gMolten\" cx=\"50%\" cy=\"50%\" r=\"62%\">\n            <stop offset=\"0%\"  stop-color=\"#A63008\"/>\n            <stop offset=\"38%\" stop-color=\"#5E1000\"/>\n            <stop offset=\"72%\" stop-color=\"#280400\"/>\n            <stop offset=\"100%\" stop-color=\"#0C0100\"/>\n          </radialGradient>\n          <radialGradient id=\"gBellyShade\" cx=\"46%\" cy=\"50%\" r=\"52%\">\n            <stop offset=\"0%\" stop-color=\"#000000\" stop-opacity=\"0\"/>\n            <stop offset=\"52%\" stop-color=\"#000000\" stop-opacity=\".02\"/>\n            <stop offset=\"82%\" stop-color=\"#080C14\" stop-opacity=\".20\"/>\n            <stop offset=\"100%\" stop-color=\"#080C14\" stop-opacity=\".46\"/>\n          </radialGradient>\n          <radialGradient id=\"gCorrode\" cx=\"50%\" cy=\"50%\" r=\"50%\">\n            <stop offset=\"0%\" stop-color=\"#04060A\" stop-opacity=\"1\"/>\n            <stop offset=\"74%\" stop-color=\"#04060A\" stop-opacity=\"1\"/>\n            <stop offset=\"90%\" stop-color=\"#070A12\" stop-opacity=\".86\"/>\n            <stop offset=\"100%\" stop-color=\"#0B0F1A\" stop-opacity=\"0\"/>\n          </radialGradient>\n          <radialGradient id=\"gEye\" cx=\"50%\" cy=\"50%\" r=\"50%\">\n            <stop offset=\"0%\" stop-color=\"#FFE2BC\" stop-opacity=\".95\"/>\n            <stop offset=\"18%\" stop-color=\"#FF9A4D\" stop-opacity=\".72\"/>\n            <stop offset=\"46%\" stop-color=\"#FF5C1C\" stop-opacity=\".30\"/>\n            <stop offset=\"100%\" stop-color=\"#FF4A16\" stop-opacity=\"0\"/>\n          </radialGradient>\n          <radialGradient id=\"gBeam\" cx=\"50%\" cy=\"50%\" r=\"50%\">\n            <stop offset=\"0%\" stop-color=\"#FFB878\" stop-opacity=\".55\"/>\n            <stop offset=\"38%\" stop-color=\"#FF6B22\" stop-opacity=\".16\"/>\n            <stop offset=\"100%\" stop-color=\"#FF4A16\" stop-opacity=\"0\"/>\n          </radialGradient>\n          <filter id=\"fGlowSoft\" x=\"-60%\" y=\"-60%\" width=\"220%\" height=\"220%\">\n            <feGaussianBlur stdDeviation=\"6\"/>\n          </filter>\n          <radialGradient id=\"gFire\" cx=\"50%\" cy=\"50%\" r=\"50%\">\n            <stop offset=\"0%\"   stop-color=\"#FFFFFF\" stop-opacity=\"1\"/>\n            <stop offset=\"16%\"  stop-color=\"#FFF0D2\" stop-opacity=\".98\"/>\n            <stop offset=\"34%\"  stop-color=\"#FFC06A\" stop-opacity=\".86\"/>\n            <stop offset=\"56%\"  stop-color=\"#FF7420\" stop-opacity=\".52\"/>\n            <stop offset=\"78%\"  stop-color=\"#E0300A\" stop-opacity=\".20\"/>\n            <stop offset=\"100%\" stop-color=\"#A01800\" stop-opacity=\"0\"/>\n          </radialGradient>\n          <radialGradient id=\"gFire2\" cx=\"50%\" cy=\"50%\" r=\"50%\">\n            <stop offset=\"0%\"   stop-color=\"#FFD9A8\" stop-opacity=\".72\"/>\n            <stop offset=\"42%\"  stop-color=\"#FF8A38\" stop-opacity=\".34\"/>\n            <stop offset=\"100%\" stop-color=\"#FF4A16\" stop-opacity=\"0\"/>\n          </radialGradient>\n          <filter id=\"fRayBlur\" x=\"-70%\" y=\"-70%\" width=\"240%\" height=\"240%\">\n            <feGaussianBlur stdDeviation=\"9\"/>\n          </filter>\n          <filter id=\"fRingBlur\" x=\"-50%\" y=\"-50%\" width=\"200%\" height=\"200%\">\n            <feGaussianBlur stdDeviation=\"13\"/>\n          </filter>\n          <filter id=\"fEmberBlur\" x=\"-300%\" y=\"-300%\" width=\"700%\" height=\"700%\">\n            <feGaussianBlur stdDeviation=\"3.2\"/>\n          </filter>\n          <pattern id=\"patArmor\" width=\"22\" height=\"22\" patternUnits=\"userSpaceOnUse\"\n                   patternTransform=\"rotate(-26)\">\n            <rect width=\"22\" height=\"22\" fill=\"none\"/>\n            <line x1=\"0\" y1=\"0\" x2=\"0\" y2=\"22\" stroke=\"#6E9BCE\" stroke-width=\"1.3\"/>\n          </pattern>\n          <radialGradient id=\"gEvilEye\" cx=\"54%\" cy=\"48%\" r=\"64%\">\n            <stop offset=\"0%\"  stop-color=\"#FF8A48\"/>\n            <stop offset=\"14%\" stop-color=\"#FF3E14\"/>\n            <stop offset=\"38%\" stop-color=\"#D41000\"/>\n            <stop offset=\"64%\" stop-color=\"#8E0400\"/>\n            <stop offset=\"86%\" stop-color=\"#4E0000\"/>\n            <stop offset=\"100%\" stop-color=\"#200000\"/>\n          </radialGradient>\n          <radialGradient id=\"gSlit\" cx=\"50%\" cy=\"50%\" r=\"50%\">\n            <stop offset=\"0%\"  stop-color=\"#FFE0B8\" stop-opacity=\"1\"/>\n            <stop offset=\"30%\" stop-color=\"#FF6A26\" stop-opacity=\".92\"/>\n            <stop offset=\"70%\" stop-color=\"#FF2A00\" stop-opacity=\".45\"/>\n            <stop offset=\"100%\" stop-color=\"#C00000\" stop-opacity=\"0\"/>\n          </radialGradient>\n          <filter id=\"fCorrode\" x=\"-25%\" y=\"-25%\" width=\"150%\" height=\"150%\">\n            <feTurbulence type=\"fractalNoise\" baseFrequency=\"0.011 0.009\" numOctaves=\"3\"\n                          seed=\"17\" result=\"n\"/>\n            <feDisplacementMap in=\"SourceGraphic\" in2=\"n\" scale=\"68\"\n                               xChannelSelector=\"R\" yChannelSelector=\"G\"/>\n          </filter>\n          <radialGradient id=\"gRedHalo\" cx=\"50%\" cy=\"50%\" r=\"50%\">\n            <stop offset=\"0%\"  stop-color=\"#FF3A22\" stop-opacity=\".58\"/>\n            <stop offset=\"30%\" stop-color=\"#E00800\" stop-opacity=\".30\"/>\n            <stop offset=\"64%\" stop-color=\"#900000\" stop-opacity=\".12\"/>\n            <stop offset=\"100%\" stop-color=\"#4A0000\" stop-opacity=\"0\"/>\n          </radialGradient>\n          <radialGradient id=\"gPupilCore\" cx=\"50%\" cy=\"50%\" r=\"50%\">\n            <stop offset=\"0%\"  stop-color=\"#FFD0A0\" stop-opacity=\".95\"/>\n            <stop offset=\"42%\" stop-color=\"#FF5A18\" stop-opacity=\".62\"/>\n            <stop offset=\"100%\" stop-color=\"#FF2A00\" stop-opacity=\"0\"/>\n          </radialGradient>\n        </defs>\n\n        <!-- ===== 数据环（鲸鱼之后，缓慢旋转） ===== -->\n        <g id=\"ringBase\" class=\"ringBase\">\n          <circle cx=\"810\" cy=\"740\" r=\"838\" stroke-width=\".8\" stroke-dasharray=\"2 16\"/>\n          <circle cx=\"810\" cy=\"740\" r=\"812\" stroke-width=\".6\" stroke-dasharray=\"54 26\"/>\n          <circle cx=\"810\" cy=\"740\" r=\"884\" stroke-width=\".7\" stroke-dasharray=\"1 30\"/>\n        </g>\n\n        <!-- ===== 背光轮廓（觉醒后勾边） ===== -->\n        <g id=\"rimG\" style=\"opacity:0\" filter=\"url(#fGlowSoft)\">\n          <use href=\"#pBody\" fill=\"none\" stroke=\"#FF7A30\" stroke-width=\"7\"/>\n        </g>\n\n        <!-- ===== 鲸鱼本体 ===== -->\n        <g id=\"whaleG\">\n          <path id=\"pBody\" class=\"pBody\" d=\"M 1520.00 351.00 C 1518.50 347.00 1515.33 344.83 1513.00 343.00 C 1510.67 341.17 1508.33 340.50 1506.00 340.00 C 1503.67 339.50 1502.33 338.83 1499.00 340.00 C 1495.67 341.17 1493.00 341.33 1486.00 347.00 C 1479.00 352.67 1466.00 367.17 1457.00 374.00 C 1448.00 380.83 1440.67 384.50 1432.00 388.00 C 1423.33 391.50 1414.67 393.50 1405.00 395.00 C 1395.33 396.50 1382.83 396.00 1374.00 397.00 C 1365.17 398.00 1359.67 399.00 1352.00 401.00 C 1344.33 403.00 1337.00 404.67 1328.00 409.00 C 1319.00 413.33 1305.33 421.83 1298.00 427.00 C 1290.67 432.17 1288.33 435.33 1284.00 440.00 C 1279.67 444.67 1274.67 452.50 1272.00 455.00 C 1269.33 457.50 1270.50 461.33 1268.00 455.00 C 1265.50 448.67 1262.00 428.33 1257.00 417.00 C 1252.00 405.67 1244.83 395.50 1238.00 387.00 C 1231.17 378.50 1226.83 374.00 1216.00 366.00 C 1205.17 358.00 1182.50 345.67 1173.00 339.00 C 1163.50 332.33 1163.67 331.83 1159.00 326.00 C 1154.33 320.17 1149.00 313.17 1145.00 304.00 C 1141.00 294.83 1138.17 278.50 1135.00 271.00 C 1131.83 263.50 1128.50 261.50 1126.00 259.00 C 1123.50 256.50 1122.50 256.50 1120.00 256.00 C 1117.50 255.50 1113.50 255.50 1111.00 256.00 C 1108.50 256.50 1108.33 255.33 1105.00 259.00 C 1101.67 262.67 1095.17 271.00 1091.00 278.00 C 1086.83 285.00 1083.50 292.50 1080.00 301.00 C 1076.50 309.50 1073.17 317.67 1070.00 329.00 C 1066.83 340.33 1062.83 356.00 1061.00 369.00 C 1059.17 382.00 1058.50 394.67 1059.00 407.00 C 1059.50 419.33 1062.17 433.83 1064.00 443.00 C 1065.83 452.17 1067.17 454.83 1070.00 462.00 C 1072.83 469.17 1075.50 476.67 1081.00 486.00 C 1086.50 495.33 1090.67 504.50 1103.00 518.00 C 1115.33 531.50 1145.00 556.33 1155.00 567.00 C 1165.00 577.67 1161.83 576.83 1163.00 582.00 C 1164.17 587.17 1163.67 592.50 1162.00 598.00 C 1160.33 603.50 1156.83 610.17 1153.00 615.00 C 1149.17 619.83 1144.33 624.00 1139.00 627.00 C 1133.67 630.00 1126.67 632.00 1121.00 633.00 C 1115.33 634.00 1111.50 634.00 1105.00 633.00 C 1098.50 632.00 1089.50 629.83 1082.00 627.00 C 1074.50 624.17 1067.67 620.67 1060.00 616.00 C 1052.33 611.33 1045.50 606.83 1036.00 599.00 C 1026.50 591.17 1021.00 586.67 1003.00 569.00 C 985.00 551.33 948.83 512.67 928.00 493.00 C 907.17 473.33 892.17 462.17 878.00 451.00 C 863.83 439.83 851.17 432.50 843.00 426.00 C 834.83 419.50 833.33 418.00 829.00 412.00 C 824.67 406.00 819.33 397.83 817.00 390.00 C 814.67 382.17 814.67 371.83 815.00 365.00 C 815.33 358.17 817.00 354.50 819.00 349.00 C 821.00 343.50 821.00 341.83 827.00 332.00 C 833.00 322.17 850.33 299.17 855.00 290.00 C 859.67 280.83 855.83 280.50 855.00 277.00 C 854.17 273.50 851.83 271.00 850.00 269.00 C 848.17 267.00 848.33 266.33 844.00 265.00 C 839.67 263.67 832.17 261.50 824.00 261.00 C 815.83 260.50 809.83 260.00 795.00 262.00 C 780.17 264.00 754.00 268.17 735.00 273.00 C 716.00 277.83 701.67 282.17 681.00 291.00 C 660.33 299.83 625.83 319.17 611.00 326.00 C 596.17 332.83 610.00 331.00 592.00 332.00 C 574.00 333.00 523.00 331.50 503.00 332.00 C 483.00 332.50 487.83 332.33 472.00 335.00 C 456.17 337.67 426.00 343.33 408.00 348.00 C 390.00 352.67 379.00 356.83 364.00 363.00 C 349.00 369.17 332.17 377.17 318.00 385.00 C 303.83 392.83 290.50 401.83 279.00 410.00 C 267.50 418.17 259.50 424.67 249.00 434.00 C 238.50 443.33 225.67 455.50 216.00 466.00 C 206.33 476.50 198.33 487.17 191.00 497.00 C 183.67 506.83 178.33 514.33 172.00 525.00 C 165.67 535.67 158.17 550.33 153.00 561.00 C 147.83 571.67 145.17 577.67 141.00 589.00 C 136.83 600.33 131.67 615.33 128.00 629.00 C 124.33 642.67 121.33 655.83 119.00 671.00 C 116.67 686.17 114.83 704.00 114.00 720.00 C 113.17 736.00 113.50 753.67 114.00 767.00 C 114.50 780.33 115.17 787.00 117.00 800.00 C 118.83 813.00 122.33 832.50 125.00 845.00 C 127.67 857.50 129.33 863.50 133.00 875.00 C 136.67 886.50 140.83 899.50 147.00 914.00 C 153.17 928.50 161.00 945.83 170.00 962.00 C 179.00 978.17 189.17 994.83 201.00 1011.00 C 212.83 1027.17 226.67 1043.83 241.00 1059.00 C 255.33 1074.17 270.67 1088.50 287.00 1102.00 C 303.33 1115.50 318.83 1127.33 339.00 1140.00 C 359.17 1152.67 388.67 1168.50 408.00 1178.00 C 427.33 1187.50 436.33 1190.67 455.00 1197.00 C 473.67 1203.33 501.00 1211.33 520.00 1216.00 C 539.00 1220.67 552.33 1222.67 569.00 1225.00 C 585.67 1227.33 602.50 1229.17 620.00 1230.00 C 637.50 1230.83 657.17 1230.67 674.00 1230.00 C 690.83 1229.33 703.00 1228.50 721.00 1226.00 C 739.00 1223.50 760.33 1220.33 782.00 1215.00 C 803.67 1209.67 828.17 1202.67 851.00 1194.00 C 873.83 1185.33 900.33 1172.83 919.00 1163.00 C 937.67 1153.17 946.67 1137.50 963.00 1135.00 C 979.33 1132.50 997.33 1144.67 1017.00 1148.00 C 1036.67 1151.33 1062.00 1154.17 1081.00 1155.00 C 1100.00 1155.83 1119.67 1153.83 1131.00 1153.00 C 1142.33 1152.17 1142.33 1151.67 1149.00 1150.00 C 1155.67 1148.33 1165.50 1145.33 1171.00 1143.00 C 1176.50 1140.67 1178.67 1139.17 1182.00 1136.00 C 1185.33 1132.83 1189.17 1128.17 1191.00 1124.00 C 1192.83 1119.83 1193.67 1115.67 1193.00 1111.00 C 1192.33 1106.33 1190.67 1100.67 1187.00 1096.00 C 1183.33 1091.33 1188.33 1093.50 1171.00 1083.00 C 1153.67 1072.50 1098.00 1042.17 1083.00 1033.00 C 1068.00 1023.83 1076.33 1034.17 1081.00 1028.00 C 1085.67 1021.83 1099.33 1010.00 1111.00 996.00 C 1122.67 982.00 1140.00 959.67 1151.00 944.00 C 1162.00 928.33 1168.83 916.50 1177.00 902.00 C 1185.17 887.50 1191.33 877.17 1200.00 857.00 C 1208.67 836.83 1221.50 803.17 1229.00 781.00 C 1236.50 758.83 1240.17 743.50 1245.00 724.00 C 1249.83 704.50 1253.67 679.50 1258.00 664.00 C 1262.33 648.50 1266.50 639.33 1271.00 631.00 C 1275.50 622.67 1279.33 619.00 1285.00 614.00 C 1290.67 609.00 1291.33 605.83 1305.00 601.00 C 1318.67 596.17 1350.33 590.67 1367.00 585.00 C 1383.67 579.33 1394.50 572.83 1405.00 567.00 C 1415.50 561.17 1421.17 557.17 1430.00 550.00 C 1438.83 542.83 1448.83 534.50 1458.00 524.00 C 1467.17 513.50 1476.83 501.17 1485.00 487.00 C 1493.17 472.83 1501.17 455.83 1507.00 439.00 C 1512.83 422.17 1517.50 398.00 1520.00 386.00 C 1522.50 374.00 1522.00 372.83 1522.00 367.00 C 1522.00 361.17 1521.50 355.00 1520.00 351.00 Z\"/>\n          <g clip-path=\"url(#clipBody)\" class=\"armorPat\">\n            <rect x=\"0\" y=\"0\" width=\"1614\" height=\"1460\" fill=\"url(#patArmor)\"/>\n          </g>\n          <path id=\"pBelly\" class=\"pBelly\" d=\"M 183.00 654.00 C 180.00 658.50 177.50 661.50 175.00 671.00 C 172.50 680.50 169.17 690.83 168.00 711.00 C 166.83 731.17 167.00 771.33 168.00 792.00 C 169.00 812.67 172.00 823.50 174.00 835.00 C 176.00 846.50 175.50 846.50 180.00 861.00 C 184.50 875.50 194.83 906.33 201.00 922.00 C 207.17 937.67 212.00 945.67 217.00 955.00 C 222.00 964.33 221.83 965.17 231.00 978.00 C 240.17 990.83 259.00 1016.83 272.00 1032.00 C 285.00 1047.17 298.17 1059.00 309.00 1069.00 C 319.83 1079.00 326.33 1084.00 337.00 1092.00 C 347.67 1100.00 358.67 1108.33 373.00 1117.00 C 387.33 1125.67 404.00 1135.33 423.00 1144.00 C 442.00 1152.67 465.67 1162.17 487.00 1169.00 C 508.33 1175.83 528.83 1181.00 551.00 1185.00 C 573.17 1189.00 597.33 1191.83 620.00 1193.00 C 642.67 1194.17 668.17 1193.17 687.00 1192.00 C 705.83 1190.83 718.17 1188.50 733.00 1186.00 C 747.83 1183.50 755.83 1182.83 776.00 1177.00 C 796.17 1171.17 833.33 1159.00 854.00 1151.00 C 874.67 1143.00 889.33 1134.50 900.00 1129.00 C 910.67 1123.50 921.17 1123.00 918.00 1118.00 L 881.00 1099.00 C 866.33 1089.50 844.67 1075.00 830.00 1061.00 C 815.33 1047.00 801.67 1027.17 793.00 1015.00 C 784.33 1002.83 781.67 995.50 778.00 988.00 C 774.33 980.50 776.00 992.33 771.00 970.00 C 766.00 947.67 762.50 861.33 748.00 854.00 L 684.00 926.00 C 672.67 938.17 683.00 933.67 680.00 927.00 C 677.00 920.33 672.33 906.83 666.00 886.00 C 659.67 865.17 646.00 817.00 642.00 802.00 C 638.00 787.00 652.50 783.83 642.00 796.00 L 579.00 875.00 C 567.33 889.00 576.17 886.67 572.00 880.00 C 567.83 873.33 562.17 857.33 554.00 835.00 C 545.83 812.67 538.17 745.17 523.00 746.00 L 463.00 840.00 C 452.17 856.17 468.67 866.17 458.00 843.00 C 447.33 819.83 414.00 729.17 399.00 701.00 C 384.00 672.83 377.67 681.33 368.00 674.00 C 358.33 666.67 349.50 661.83 341.00 657.00 C 332.50 652.17 325.67 648.67 317.00 645.00 C 308.33 641.33 298.00 637.50 289.00 635.00 C 280.00 632.50 272.67 630.83 263.00 630.00 C 253.33 629.17 239.83 629.17 231.00 630.00 C 222.17 630.83 216.33 632.67 210.00 635.00 C 203.67 637.33 197.50 640.83 193.00 644.00 C 188.50 647.17 186.00 649.50 183.00 654.00 Z\"/>\n          <g clip-path=\"url(#clipBelly)\">\n            <rect x=\"90\" y=\"570\" width=\"880\" height=\"680\" fill=\"url(#gBellyShade)\"/>\n          </g>\n          <path id=\"pY\" class=\"pY\" d=\"M 530.00 363.00 L 519.00 371.00 L 517.00 375.00 L 517.00 386.00 L 580.00 523.00 L 521.00 581.00 L 517.00 587.00 L 516.00 596.00 L 520.00 605.00 L 610.00 719.00 L 619.00 727.00 L 631.00 728.00 L 636.00 726.00 L 643.00 718.00 L 644.00 706.00 L 588.00 634.00 L 583.00 634.00 L 585.00 630.00 L 557.00 596.00 L 557.00 593.00 L 615.00 536.00 L 618.00 530.00 L 617.00 518.00 L 550.00 372.00 L 541.00 364.00 L 530.00 363.00 Z\"/>\n          <path id=\"pYCore\" class=\"pYCore\" d=\"M 533.00 373.00 L 528.00 376.00 L 527.00 381.00 L 593.00 524.00 L 530.00 587.00 L 527.00 596.00 L 620.00 714.00 L 628.00 718.00 L 633.00 714.00 L 632.00 706.00 L 543.00 595.00 L 543.00 592.00 L 606.00 530.00 L 608.00 525.00 L 541.00 379.00 L 537.00 374.00 L 533.00 373.00 Z\"/>\n      <path class=\"pGray\" d=\"M 705.00 467.00 L 697.00 463.00 L 614.00 509.00 L 619.00 518.00 L 619.00 529.00 L 622.00 523.00 L 702.00 479.00 L 703.00 476.00 L 706.00 475.00 L 705.00 467.00 Z\"/>\n      <path class=\"pGray\" d=\"M 515.00 590.00 L 513.00 594.00 L 444.00 627.00 L 441.00 631.00 L 441.00 637.00 L 446.00 642.00 L 452.00 642.00 L 519.00 609.00 L 523.00 610.00 L 515.00 599.00 L 515.00 590.00 Z\"/>\n          <path id=\"pEye\" class=\"pEye\" d=\"M 1017.00 639.00 C 1017.17 632.33 1026.17 636.67 1016.00 636.00 C 1005.83 635.33 973.67 634.33 956.00 635.00 C 938.33 635.67 926.33 637.17 910.00 640.00 C 893.67 642.83 873.17 647.67 858.00 652.00 C 842.83 656.33 827.67 662.50 819.00 666.00 C 810.33 669.50 805.33 668.00 806.00 673.00 C 806.67 678.00 817.50 689.50 823.00 696.00 C 828.50 702.50 832.50 706.67 839.00 712.00 C 845.50 717.33 855.67 724.17 862.00 728.00 C 868.33 731.83 869.50 732.50 877.00 735.00 C 884.50 737.50 896.50 741.67 907.00 743.00 C 917.50 744.33 931.67 743.67 940.00 743.00 C 948.33 742.33 951.50 740.83 957.00 739.00 C 962.50 737.17 968.33 734.50 973.00 732.00 C 977.67 729.50 980.33 728.17 985.00 724.00 C 989.67 719.83 996.83 712.50 1001.00 707.00 C 1005.17 701.50 1007.67 696.17 1010.00 691.00 C 1012.33 685.83 1013.83 684.67 1015.00 676.00 C 1016.17 667.33 1016.83 645.67 1017.00 639.00 Z\"/>\n          <ellipse id=\"pPupil\" class=\"pPupil\" cx=\"905\" cy=\"700\" rx=\"8\" ry=\"32\"/>\n          <g clip-path=\"url(#clipEye)\">\n            <rect x=\"770\" y=\"612\" width=\"300\" height=\"62\" fill=\"url(#gLid)\"/>\n          </g>\n          <path id=\"traceBody\" class=\"traceBody\" d=\"M 1520.00 351.00 C 1518.50 347.00 1515.33 344.83 1513.00 343.00 C 1510.67 341.17 1508.33 340.50 1506.00 340.00 C 1503.67 339.50 1502.33 338.83 1499.00 340.00 C 1495.67 341.17 1493.00 341.33 1486.00 347.00 C 1479.00 352.67 1466.00 367.17 1457.00 374.00 C 1448.00 380.83 1440.67 384.50 1432.00 388.00 C 1423.33 391.50 1414.67 393.50 1405.00 395.00 C 1395.33 396.50 1382.83 396.00 1374.00 397.00 C 1365.17 398.00 1359.67 399.00 1352.00 401.00 C 1344.33 403.00 1337.00 404.67 1328.00 409.00 C 1319.00 413.33 1305.33 421.83 1298.00 427.00 C 1290.67 432.17 1288.33 435.33 1284.00 440.00 C 1279.67 444.67 1274.67 452.50 1272.00 455.00 C 1269.33 457.50 1270.50 461.33 1268.00 455.00 C 1265.50 448.67 1262.00 428.33 1257.00 417.00 C 1252.00 405.67 1244.83 395.50 1238.00 387.00 C 1231.17 378.50 1226.83 374.00 1216.00 366.00 C 1205.17 358.00 1182.50 345.67 1173.00 339.00 C 1163.50 332.33 1163.67 331.83 1159.00 326.00 C 1154.33 320.17 1149.00 313.17 1145.00 304.00 C 1141.00 294.83 1138.17 278.50 1135.00 271.00 C 1131.83 263.50 1128.50 261.50 1126.00 259.00 C 1123.50 256.50 1122.50 256.50 1120.00 256.00 C 1117.50 255.50 1113.50 255.50 1111.00 256.00 C 1108.50 256.50 1108.33 255.33 1105.00 259.00 C 1101.67 262.67 1095.17 271.00 1091.00 278.00 C 1086.83 285.00 1083.50 292.50 1080.00 301.00 C 1076.50 309.50 1073.17 317.67 1070.00 329.00 C 1066.83 340.33 1062.83 356.00 1061.00 369.00 C 1059.17 382.00 1058.50 394.67 1059.00 407.00 C 1059.50 419.33 1062.17 433.83 1064.00 443.00 C 1065.83 452.17 1067.17 454.83 1070.00 462.00 C 1072.83 469.17 1075.50 476.67 1081.00 486.00 C 1086.50 495.33 1090.67 504.50 1103.00 518.00 C 1115.33 531.50 1145.00 556.33 1155.00 567.00 C 1165.00 577.67 1161.83 576.83 1163.00 582.00 C 1164.17 587.17 1163.67 592.50 1162.00 598.00 C 1160.33 603.50 1156.83 610.17 1153.00 615.00 C 1149.17 619.83 1144.33 624.00 1139.00 627.00 C 1133.67 630.00 1126.67 632.00 1121.00 633.00 C 1115.33 634.00 1111.50 634.00 1105.00 633.00 C 1098.50 632.00 1089.50 629.83 1082.00 627.00 C 1074.50 624.17 1067.67 620.67 1060.00 616.00 C 1052.33 611.33 1045.50 606.83 1036.00 599.00 C 1026.50 591.17 1021.00 586.67 1003.00 569.00 C 985.00 551.33 948.83 512.67 928.00 493.00 C 907.17 473.33 892.17 462.17 878.00 451.00 C 863.83 439.83 851.17 432.50 843.00 426.00 C 834.83 419.50 833.33 418.00 829.00 412.00 C 824.67 406.00 819.33 397.83 817.00 390.00 C 814.67 382.17 814.67 371.83 815.00 365.00 C 815.33 358.17 817.00 354.50 819.00 349.00 C 821.00 343.50 821.00 341.83 827.00 332.00 C 833.00 322.17 850.33 299.17 855.00 290.00 C 859.67 280.83 855.83 280.50 855.00 277.00 C 854.17 273.50 851.83 271.00 850.00 269.00 C 848.17 267.00 848.33 266.33 844.00 265.00 C 839.67 263.67 832.17 261.50 824.00 261.00 C 815.83 260.50 809.83 260.00 795.00 262.00 C 780.17 264.00 754.00 268.17 735.00 273.00 C 716.00 277.83 701.67 282.17 681.00 291.00 C 660.33 299.83 625.83 319.17 611.00 326.00 C 596.17 332.83 610.00 331.00 592.00 332.00 C 574.00 333.00 523.00 331.50 503.00 332.00 C 483.00 332.50 487.83 332.33 472.00 335.00 C 456.17 337.67 426.00 343.33 408.00 348.00 C 390.00 352.67 379.00 356.83 364.00 363.00 C 349.00 369.17 332.17 377.17 318.00 385.00 C 303.83 392.83 290.50 401.83 279.00 410.00 C 267.50 418.17 259.50 424.67 249.00 434.00 C 238.50 443.33 225.67 455.50 216.00 466.00 C 206.33 476.50 198.33 487.17 191.00 497.00 C 183.67 506.83 178.33 514.33 172.00 525.00 C 165.67 535.67 158.17 550.33 153.00 561.00 C 147.83 571.67 145.17 577.67 141.00 589.00 C 136.83 600.33 131.67 615.33 128.00 629.00 C 124.33 642.67 121.33 655.83 119.00 671.00 C 116.67 686.17 114.83 704.00 114.00 720.00 C 113.17 736.00 113.50 753.67 114.00 767.00 C 114.50 780.33 115.17 787.00 117.00 800.00 C 118.83 813.00 122.33 832.50 125.00 845.00 C 127.67 857.50 129.33 863.50 133.00 875.00 C 136.67 886.50 140.83 899.50 147.00 914.00 C 153.17 928.50 161.00 945.83 170.00 962.00 C 179.00 978.17 189.17 994.83 201.00 1011.00 C 212.83 1027.17 226.67 1043.83 241.00 1059.00 C 255.33 1074.17 270.67 1088.50 287.00 1102.00 C 303.33 1115.50 318.83 1127.33 339.00 1140.00 C 359.17 1152.67 388.67 1168.50 408.00 1178.00 C 427.33 1187.50 436.33 1190.67 455.00 1197.00 C 473.67 1203.33 501.00 1211.33 520.00 1216.00 C 539.00 1220.67 552.33 1222.67 569.00 1225.00 C 585.67 1227.33 602.50 1229.17 620.00 1230.00 C 637.50 1230.83 657.17 1230.67 674.00 1230.00 C 690.83 1229.33 703.00 1228.50 721.00 1226.00 C 739.00 1223.50 760.33 1220.33 782.00 1215.00 C 803.67 1209.67 828.17 1202.67 851.00 1194.00 C 873.83 1185.33 900.33 1172.83 919.00 1163.00 C 937.67 1153.17 946.67 1137.50 963.00 1135.00 C 979.33 1132.50 997.33 1144.67 1017.00 1148.00 C 1036.67 1151.33 1062.00 1154.17 1081.00 1155.00 C 1100.00 1155.83 1119.67 1153.83 1131.00 1153.00 C 1142.33 1152.17 1142.33 1151.67 1149.00 1150.00 C 1155.67 1148.33 1165.50 1145.33 1171.00 1143.00 C 1176.50 1140.67 1178.67 1139.17 1182.00 1136.00 C 1185.33 1132.83 1189.17 1128.17 1191.00 1124.00 C 1192.83 1119.83 1193.67 1115.67 1193.00 1111.00 C 1192.33 1106.33 1190.67 1100.67 1187.00 1096.00 C 1183.33 1091.33 1188.33 1093.50 1171.00 1083.00 C 1153.67 1072.50 1098.00 1042.17 1083.00 1033.00 C 1068.00 1023.83 1076.33 1034.17 1081.00 1028.00 C 1085.67 1021.83 1099.33 1010.00 1111.00 996.00 C 1122.67 982.00 1140.00 959.67 1151.00 944.00 C 1162.00 928.33 1168.83 916.50 1177.00 902.00 C 1185.17 887.50 1191.33 877.17 1200.00 857.00 C 1208.67 836.83 1221.50 803.17 1229.00 781.00 C 1236.50 758.83 1240.17 743.50 1245.00 724.00 C 1249.83 704.50 1253.67 679.50 1258.00 664.00 C 1262.33 648.50 1266.50 639.33 1271.00 631.00 C 1275.50 622.67 1279.33 619.00 1285.00 614.00 C 1290.67 609.00 1291.33 605.83 1305.00 601.00 C 1318.67 596.17 1350.33 590.67 1367.00 585.00 C 1383.67 579.33 1394.50 572.83 1405.00 567.00 C 1415.50 561.17 1421.17 557.17 1430.00 550.00 C 1438.83 542.83 1448.83 534.50 1458.00 524.00 C 1467.17 513.50 1476.83 501.17 1485.00 487.00 C 1493.17 472.83 1501.17 455.83 1507.00 439.00 C 1512.83 422.17 1517.50 398.00 1520.00 386.00 C 1522.50 374.00 1522.00 372.83 1522.00 367.00 C 1522.00 361.17 1521.50 355.00 1520.00 351.00 Z\"/>\n        </g>\n\n        <!-- ===== 眼角血丝（噬入眼周） ===== -->\n        <g clip-path=\"url(#clipBody)\">\n          <g id=\"eyeVeinG\" style=\"opacity:0\">\n            <path class=\"eyeVein\" d=\"M 1016 640 L 1048 612 L 1072 620 L 1096 606\"/>\n            <path class=\"eyeVein\" d=\"M 1012 698 L 1052 712 L 1066 742\"/>\n            <path class=\"eyeVein\" d=\"M 808 672 L 778 654 L 750 660 L 722 650\"/>\n            <path class=\"eyeVein\" d=\"M 818 702 L 786 726 L 768 752\"/>\n            <path class=\"eyeVein\" d=\"M 1010 664 L 1058 650 L 1102 662 L 1136 652\"/>\n            <path class=\"eyeVein\" d=\"M 998 724 L 1044 758 L 1056 802\"/>\n            <path class=\"eyeVein\" d=\"M 834 660 L 806 634 L 776 632\"/>\n            <path class=\"eyeVein\" d=\"M 872 738 L 852 782 L 816 800\"/>\n            <path class=\"eyeVein\" d=\"M 958 640 L 986 598 L 1020 588\"/>\n          </g>\n        </g>\n\n        <!-- ===== 眼内血丝（裁在眼白内，觉醒后浮现） ===== -->\n        <g clip-path=\"url(#clipEye)\">\n          <g id=\"eyeInnerG\" style=\"opacity:0\">\n            <path class=\"eyeVeinThin\" d=\"M 1016 668 C 980 658 956 672 934 666\"/>\n            <path class=\"eyeVeinThin\" d=\"M 1016 704 C 982 702 964 716 942 718\"/>\n            <path class=\"eyeVeinThin\" d=\"M 858 658 C 888 666 906 674 918 690\"/>\n            <path class=\"eyeVeinThin\" d=\"M 908 744 C 902 720 898 704 900 688\"/>\n            <path class=\"eyeVeinThin\" d=\"M 1016 686 C 976 682 948 690 926 682\"/>\n            <path class=\"eyeVeinThin\" d=\"M 846 686 C 876 692 892 700 902 712\"/>\n            <path class=\"eyeVeinThin\" d=\"M 966 636 C 976 660 980 676 978 696\"/>\n            <path class=\"eyeVeinThin\" d=\"M 890 740 C 894 722 898 712 906 704\"/>\n            <path class=\"eyeVeinThin\" d=\"M 1016 652 C 986 646 968 652 952 646\"/>\n            <path class=\"eyeVeinThin\" d=\"M 1016 716 C 990 724 972 736 956 740\"/>\n            <path class=\"eyeVeinThin\" d=\"M 838 674 C 862 682 880 686 892 700\"/>\n            <path class=\"eyeVeinThin\" d=\"M 1016 672 C 992 668 978 674 966 682\"/>\n            <path class=\"eyeVeinThin\" d=\"M 930 636 C 934 660 938 676 940 692\"/>\n            <path class=\"eyeVeinThin\" d=\"M 862 700 C 880 706 892 714 900 726\"/>\n          </g>\n        </g>\n\n        <!-- ===== 眼部能量 ===== -->\n        <circle id=\"beamGlow\" class=\"beamGlow\" cx=\"915\" cy=\"690\" r=\"300\" fill=\"url(#gBeam)\"/>\n        <circle id=\"eyeRedHalo\" class=\"eyeRedHalo\" cx=\"908\" cy=\"692\" r=\"146\" fill=\"url(#gRedHalo)\"/>\n        <circle id=\"eyeGlow\" class=\"eyeGlow\" cx=\"915\" cy=\"690\" r=\"132\" fill=\"url(#gEye)\"/>\n        <ellipse id=\"pupilCore\" class=\"eyeGlow\" cx=\"905\" cy=\"700\" rx=\"22\" ry=\"58\" fill=\"url(#gSlit)\"/>\n        <ellipse id=\"pupilHot\" class=\"eyeGlow\" cx=\"905\" cy=\"700\" rx=\"6\" ry=\"36\" fill=\"#FFF6E6\"\n                 style=\"filter:drop-shadow(0 0 14px rgba(255,190,120,1))\"/>\n        <line id=\"eyeCrease\" class=\"eyeCrease\" x1=\"814\" y1=\"689\" x2=\"1012\" y2=\"689\" opacity=\"0\"/>\n\n        <!-- ===== 黑化侵蚀（裁在腹部内） ===== -->\n        <g clip-path=\"url(#clipBelly)\">\n          <circle id=\"corrode\" class=\"corrode\" cx=\"915\" cy=\"700\" r=\"0\" fill=\"url(#gCorrode)\"\n                  filter=\"url(#fCorrode)\"/>\n        </g>\n\n        <!-- ===== 破甲裂纹 / 能量脉络（裁在装甲内） ===== -->\n        <g clip-path=\"url(#clipBody)\">\n          <g id=\"haloG\"></g>\n          <g id=\"crackG\">\n        <path class=\"crack cold\" d=\"M 862 706 L 826 742 L 840 764 L 776 800 L 788 822 L 712 862 L 728 886 L 650 916 L 638 948 L 566 976 L 550 1008 L 486 1032 L 468 1062\"/>\n        <path class=\"crack cold\" d=\"M 902 648 L 892 604 L 908 586 L 886 540 L 904 522 L 880 476 L 898 458 L 874 412 L 892 392 L 872 350 L 886 320\"/>\n        <path class=\"crack cold\" d=\"M 930 748 L 918 796 L 936 818 L 916 868 L 936 892 L 918 946 L 938 972 L 922 1026\"/>\n        <path class=\"crack\" d=\"M 1018 696 L 1064 682 L 1080 660 L 1124 648 L 1138 628 L 1184 616 L 1198 596 L 1246 582\"/>\n        <path class=\"crack cold\" d=\"M 322 764 L 350 790 L 336 816 L 374 844 L 358 872 L 398 902 L 382 934 L 422 964\"/>\n        <path class=\"crack cold keep\" d=\"M 1332 402 L 1296 434 L 1312 458 L 1274 486 L 1290 510 L 1252 540 L 1268 566\"/>\n        <path class=\"crack cold keep\" d=\"M 640 424 L 670 450 L 656 476 L 694 502 L 678 530 L 718 558 L 704 586 L 744 612\"/>\n        <path class=\"crack b\" d=\"M 712 862 L 668 878 L 650 904\"/>\n        <path class=\"crack b cold\" d=\"M 886 540 L 846 556 L 828 586\"/>\n        <path class=\"crack b cold\" d=\"M 916 868 L 968 886 L 982 920\"/>\n        <path class=\"crack b cold\" d=\"M 374 844 L 330 856 L 314 886\"/>\n        <path class=\"crack b cold keep\" d=\"M 1274 486 L 1226 470 L 1204 446\"/>\n        <path class=\"crack b\" d=\"M 694 502 L 738 486 L 754 458\"/>\n        <path class=\"crack b\" d=\"M 550 1008 L 510 1024 L 494 1054\"/>\n        <path class=\"crack b cold keep\" d=\"M 1124 648 L 1108 614 L 1076 602\"/>\n        <path class=\"crack b cold\" d=\"M 918 796 L 872 812 L 856 842\"/>\n        <path class=\"crack b\" d=\"M 874 412 L 918 396 L 934 370\"/>\n        <path class=\"crack b\" d=\"M 398 902 L 356 918 L 344 946\"/>\n        <path class=\"crack b cold\" d=\"M 704 586 L 658 598 L 642 624\"/>\n          </g>\n          <g id=\"crackFlowG\"></g>\n          <g id=\"veinG\">\n        <path class=\"vein\" d=\"M 180 900 C 340 780 560 820 760 760 C 850 732 882 714 906 700\"/>\n        <path class=\"vein\" d=\"M 320 1140 C 480 1010 660 980 880 940 C 922 932 930 900 930 858\"/>\n        <path class=\"vein\" d=\"M 868 300 C 880 420 890 520 902 620\"/>\n        <path class=\"vein\" d=\"M 1240 556 C 1120 618 1000 658 942 690\"/>\n          </g>\n          <g id=\"veinFlowG\"></g>\n        </g>\n\n        <!-- ===== 收束能量环 ===== -->\n        <g id=\"ringG\" style=\"opacity:0\">\n          <circle cx=\"810\" cy=\"740\" r=\"330\" fill=\"none\" stroke=\"#FF7A38\" stroke-width=\"1.6\"\n                  stroke-dasharray=\"10 22\" opacity=\".85\"/>\n          <circle cx=\"810\" cy=\"740\" r=\"302\" fill=\"none\" stroke=\"#FFB066\" stroke-width=\".9\"\n                  stroke-dasharray=\"4 14\" opacity=\".6\"/>\n          <circle cx=\"810\" cy=\"740\" r=\"358\" fill=\"none\" stroke=\"#FF7A38\" stroke-width=\".6\"\n                  stroke-dasharray=\"60 40\" opacity=\".32\"/>\n        </g>\n\n        <!-- ===== 装甲碎片 ===== -->\n        <g clip-path=\"url(#clipBody)\"><g id=\"holeG\"></g></g>\n        <g id=\"shardG\"></g>\n\n        <!-- ===== 冲击波 ===== -->\n        <circle id=\"shock1\" class=\"shock\"     cx=\"810\" cy=\"740\" r=\"40\"/>\n        <circle id=\"shock2\" class=\"shockThin\" cx=\"810\" cy=\"740\" r=\"40\"/>\n        <circle id=\"shock3\" class=\"shock\"     cx=\"810\" cy=\"740\" r=\"40\"/>\n        <circle id=\"shock4\" class=\"shockThin\" cx=\"810\" cy=\"740\" r=\"40\"/>\n\n        <!-- ===== 粉尘冲击环（贴地扩散） ===== -->\n        <ellipse id=\"dustRing\" cx=\"810\" cy=\"880\" rx=\"60\" ry=\"16\" fill=\"none\"\n                 stroke=\"#FFB070\" stroke-width=\"30\" opacity=\"0\" filter=\"url(#fRingBlur)\"/>\n        <ellipse id=\"dustRing2\" cx=\"810\" cy=\"880\" rx=\"60\" ry=\"16\" fill=\"none\"\n                 stroke=\"#8A6B52\" stroke-width=\"22\" opacity=\"0\" filter=\"url(#fRingBlur)\"/>\n\n        <!-- ===== 爆炸核心：火球 ===== -->\n        <circle id=\"fireball\" cx=\"810\" cy=\"740\" r=\"0\" fill=\"url(#gFire)\"\n                opacity=\"0\" style=\"mix-blend-mode:screen\"/>\n        <circle id=\"fireball2\" cx=\"810\" cy=\"740\" r=\"0\" fill=\"url(#gFire2)\"\n                opacity=\"0\" style=\"mix-blend-mode:screen\"/>\n\n        <!-- ===== 径向光芒 ===== -->\n        <g id=\"rayG\" style=\"opacity:0\" filter=\"url(#fRayBlur)\"></g>\n\n        <!-- ===== 残骸（长期漂浮） ===== -->\n        <g id=\"debrisG\"></g>\n\n        <!-- ===== 余烬 ===== -->\n        <g id=\"emberG\" filter=\"url(#fEmberBlur)\"></g>\n\n        <!-- ===== 定版氛围微粒（缓慢上升，让最后一帧\"呼吸\"） ===== -->\n        <g id=\"moteG\" style=\"opacity:0\" filter=\"url(#fEmberBlur)\"></g>\n\n        <!-- ===== 速度线 ===== -->\n        <g id=\"speedG\" style=\"opacity:0\"></g>\n      </svg>\n    </div>\n\n    <div class=\"scan\" id=\"scan\"></div>\n    <div class=\"particles\" id=\"particles\"></div>\n    <div class=\"flash\" id=\"flash\"></div>\n    <div class=\"flare\" id=\"flare\">\n      <span class=\"hbar\"></span><span class=\"orb\"></span><span class=\"ring\"></span>\n    </div>\n    <div class=\"bars\" id=\"bars\"></div>\n    <div class=\"grain\"></div>\n    <div class=\"crt\"></div>\n\n    <div class=\"hud\"><span class=\"tl\"></span><span class=\"tr\"></span><span class=\"bl\"></span><span class=\"br\"></span></div>\n\n    <div class=\"topbar\">\n      <div class=\"brand\"><i class=\"dot\"></i><span id=\"brandTxt\">DSH // CORE · v2.0.7</span></div>\n      <div class=\"tc\" id=\"tcode\">00:00:00:00</div>\n    </div>\n\n    <button class=\"skip\" id=\"skipBtn\" type=\"button\" aria-label=\"跳过动画\">SKIP</button>\n\n    <div class=\"tele\" id=\"tele\">\n      <div class=\"row\" id=\"r1\"><span class=\"k\">STATUS</span><span class=\"v\" id=\"vStatus\">DORMANT</span></div>\n      <div class=\"row\" id=\"r2\"><span class=\"k\">INTEGRITY</span><span class=\"v\" id=\"vInteg\">100%</span></div>\n      <div class=\"row\" id=\"r3\"><span class=\"k\">NEURAL LINK</span><span class=\"v\" id=\"vNeural\">0.0%</span></div>\n      <div class=\"row\" id=\"r4\"><span class=\"k\">THREAT</span><span class=\"v\" id=\"vThreat\">LOW</span></div>\n      <div class=\"row\" id=\"r5\"><span class=\"k\">CORE TEMP</span><span class=\"v\" id=\"vTemp\">34°C</span></div>\n    </div>\n\n    <div class=\"cap\" id=\"cap\">\n      <div class=\"kick\" id=\"capKick\"></div>\n      <div class=\"main\" id=\"capMain\"></div>\n      <div class=\"sub\" id=\"capSub\"></div>\n      <span class=\"rule\"></span>\n    </div>\n\n    <div class=\"vo\" id=\"voLine\">\n      <span class=\"badge\">INSTR</span>\n      <span class=\"eq\"><i></i><i></i><i></i><i></i></span>\n      <span class=\"vtxt\" id=\"voTxt\"></span>\n    </div>\n\n    <div class=\"title\" id=\"title\">\n      <div class=\"main\">DSH // <b>OVERDRIVE</b></div>\n      <div class=\"sub\">CORE RECONSTRUCTED · HOST ASSIMILATED</div>\n      <div class=\"line\" id=\"titleLine\"></div>\n    </div>\n\n    <div class=\"prog\"><i id=\"progBar\"></i></div>\n\n    <div class=\"ctl\">\n      <button id=\"muteBtn\" role=\"switch\" aria-checked=\"true\">音效 开</button>\n      <button id=\"replayBtn\">重播</button>\n    </div>\n\n    <div class=\"mask\" id=\"mask\">\n      <div class=\"box\">\n        <div class=\"tag\">DSH BOOT SEQUENCE</div>\n        <h1>破甲 · 黑化 · 觉醒</h1>\n        <p>入侵检测 / 外骨骼破裂 / 宿主同化 / 限制器解除</p>\n        <p class=\"hint\">建议佩戴耳机 · 正片 15 秒 + 定版 6 秒 · 环境音效 + 英文女声旁白</p>\n        <button class=\"go\" id=\"startBtn\">启 动</button>\n      </div>\n    </div>\n\n  </div>\n</div>\n\n<!-- 第二爆素材：东哥剪映导出的 1.416s 音轨，44.1k/16bit/单声道，base64 内嵌，保证单文件离线可播。必须排在主脚本之前 -->\n"
  ODROOT.innerHTML = OD_HTML

  ODROOT.classList.add('od-root')

  var chromeSync = (function () {
    /* FIX(titlebar): Windows 原生 titleBarOverlay 不接受透明色；设成 rgba(0,0,0,0)
       会被系统回退成白色 #f9fafb（浅色主题下即右上角白条）。改用动画底色实色，
       走官方 windowsAppearance IPC 把原生标题栏染成深色，揭幕时还原。 */
    var CLEAR = 'rgba(0, 0, 0, 0)'
    var BAR_FILL = '#04060B'   /* 不透明深色，与动画背景一致 */
    var BAR_INK = '#E9EDF4'    /* 浅色按钮图标，保证 ✕ □ ⌄ 可见 */
    var TARGET_RGB = 'rgb(4, 6, 11)'
    var VARS = ['--dsw-specific-sidebar-fill', '--dsw-alias-label-primary']
    var MAX_HOLD_MS = 60000          /* 硬上限：万一动画卡住，别把按钮永久藏住 */
    var rootEl = document.documentElement
    var state = { applied: false, probe: null, settledHits: 0 }
    var savedVars = {}
    var retryTimers = []
    var keepAlive = null
    var holdTimer = null

    function isDesktopWin() {
      try {
        var nav = (typeof window !== 'undefined' && window.navigator) ||
          (typeof navigator !== 'undefined' ? navigator : null)
        if (!nav || !/Win/.test(nav.userAgent || '')) return false
        /* 判据不只认协议字符串：桌面端还会在文档上打 data-windows-titlebar 标记，
           任一个命中即认为是 Windows 桌面端，避免协议改名后整段静默失效 */
        var loc = (typeof window !== 'undefined' && window.location) ||
          (typeof location !== 'undefined' ? location : null)
        if (loc && loc.protocol === 'dsh-app:') return true
        var de = document.documentElement
        return !!(de && de.hasAttribute && de.hasAttribute('data-windows-titlebar'))
      } catch (e) { return false }
    }

    /* preload 的探针是 span，内联 background-color 的声明值里带这个 token 名 */
    function findProbe() {
      try {
        if (!document.querySelector) return null
        var el = document.querySelector('span[style*="dsw-specific-sidebar-fill"]')
        if (el) return el
        /* 兜底：某些实现不把内联样式暴露给属性选择器 */
        if (!document.querySelectorAll) return null
        var spans = document.querySelectorAll('span')
        for (var i = 0; i < spans.length; i++) {
          var s = spans[i]
          if (!s.style || typeof s.style.getPropertyValue !== 'function') continue
          var bg = s.style.getPropertyValue('background-color')
          if (bg && bg.indexOf('--dsw-specific-sidebar-fill') !== -1) return s
        }
      } catch (e) { /* 兜底不再抛 */ }
      return null
    }

    /* preload 观察 head 的 childList 与 body 的 style；两条一起打，任一条生效即可 */
    function poke() {
      try {
        if (document.head) {
          var st = document.createElement('style')
          st.setAttribute('data-dsu-chrome-poke', '1')
          st.textContent = '/*dob-poke*/'
          document.head.appendChild(st)
          if (st.parentNode) st.parentNode.removeChild(st)
        }
      } catch (e) { /* 兜底不再抛 */ }
      try {
        if (document.body && document.body.style) {
          document.body.style.setProperty('--dsu-chrome-poke', String(Date.now() % 1000000))
          document.body.style.removeProperty('--dsu-chrome-poke')
        }
      } catch (e) { /* 兜底不再抛 */ }
    }

    /** 探针是否已经真的变成目标实色；拿不到计算样式就当作「未确认」，继续补打。 */
    function settled() {
      try {
        var p = state.probe
        if (!p || p.isConnected === false) return false
        if (typeof getComputedStyle !== 'function') return false
        var bg = getComputedStyle(p).backgroundColor
        /* FIX(titlebar): 只认目标深色（rgb 或 alpha=1 的 rgba），避免主界面主题色误判为已生效 */
        return bg === TARGET_RGB || bg === 'rgba(4, 6, 11, 1)'
      } catch (e) { return false }
    }

    function apply() {
      try {
        /* 探针可能被应用重挂（主题切换 / 热重载）：缓存节点一旦脱离文档就重找，
           否则会对着死节点空打，标题栏在动画中途突然回到主题色 */
        var probe = state.probe
        if (!probe || probe.isConnected === false) probe = state.probe = findProbe()
        if (probe) {
          /* FIX(titlebar): 设成不透明深色而非透明，让 windowsAppearance IPC 拿到深色 */
          probe.style.setProperty('background-color', BAR_FILL)
          probe.style.setProperty('color', BAR_INK)
        }
        if (rootEl) {
          rootEl.style.setProperty(VARS[0], BAR_FILL)
          rootEl.style.setProperty(VARS[1], BAR_INK)
        }
        poke()
      } catch (e) { /* 兜底不再抛 */ }
    }

    function stopTimers() {
      for (var r = 0; r < retryTimers.length; r++) clearTimeout(retryTimers[r])
      retryTimers = []
      if (keepAlive) { clearInterval(keepAlive); keepAlive = null }
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null }
    }

    function hide() {
      if (!isDesktopWin()) return
      try {
        if (!state.applied) {
          state.applied = true
          state.settledHits = 0
          for (var i = 0; i < VARS.length; i++) savedVars[VARS[i]] = rootEl.style.getPropertyValue(VARS[i])
          state.probe = findProbe()
          /* 万一动画卡住不揭幕，到点强制还原，绝不把三个按钮永久藏住 */
          holdTimer = setTimeout(show, MAX_HOLD_MS)
        }
        apply()
        /* defer 注入路径下 splash.js 可能早于 preload 装探针：补打几次 */
        for (var r = 0; r < retryTimers.length; r++) clearTimeout(retryTimers[r])
        retryTimers = []
        var delays = [140, 520, 1400]
        for (var d = 0; d < delays.length; d++) retryTimers.push(setTimeout(apply, delays[d]))
        /* 自愈：应用挂载过程中若它自己重发（主题就绪）也拉回透明；
           已经连续两次确认透明就收手，别一直空打 IPC */
        if (!keepAlive) {
          keepAlive = setInterval(function () {
            if (!state.applied) return
            if (settled()) {
              if (++state.settledHits >= 2) { clearInterval(keepAlive); keepAlive = null }
              return
            }
            state.settledHits = 0
            apply()
          }, 600)
        }
      } catch (e) { /* 兜底不再抛 */ }
    }

    function show() {
      if (!state.applied) return
      state.applied = false
      try {
        stopTimers()
        var probe = state.probe
        if (probe) {
          probe.style.removeProperty('background-color')
          probe.style.removeProperty('color')
        }
        if (rootEl) {
          for (var k = 0; k < VARS.length; k++) {
            if (savedVars[VARS[k]]) rootEl.style.setProperty(VARS[k], savedVars[VARS[k]])
            else rootEl.style.removeProperty(VARS[k])
          }
        }
        poke()
        state.probe = null
        state.settledHits = 0
      } catch (e) { /* 兜底不再抛 */ }
    }

    /* 双保险：无论从哪条路退出（揭幕 / 跳过 / 自举失败 / 9 秒兜底），
       #dsh-overdrive-root 一被移除就还原标题栏 */
    var observerInstalled = false
    function installObserver() {
      if (observerInstalled) return
      observerInstalled = true
      try {
        if (typeof MutationObserver !== 'function' || !document.body) return
        var mo = new MutationObserver(function (muts) {
          for (var m = 0; m < muts.length; m++) {
            var nodes = muts[m].removedNodes
            for (var n = 0; nodes && n < nodes.length; n++) {
              if (nodes[n] && nodes[n].nodeType === 1 && nodes[n].id === ROOT_ID) { show(); return }
            }
          }
        })
        mo.observe(document.body, { childList: true })
      } catch (e) { /* 兜底不再抛 */ }
    }
    if (document.body) installObserver()
    else if (document.addEventListener) document.addEventListener('DOMContentLoaded', installObserver)

    return { hide: hide, show: show, isDesktopWin: isDesktopWin }
  })()

  var TOTAL = 15.0;
  var $ = function(id){ return ODROOT.querySelector('#' + id); };

  var stage = $('stage');
  var skyV = $('skyV'), skyCB = $('skyCB'), skyO = $('skyO'), halo = $('halo'), grid = $('grid');
  var grade = $('grade');
  var scan = $('scan'), flash = $('flash'), bars = $('bars');
  var core = $('core'), scene = $('scene');
  var particlesEl = $('particles'), dustEl = $('dust');
  var dcolL = $('dcolL'), dcolR = $('dcolR');
  var cap = $('cap'), capKick = $('capKick'), capMain = $('capMain'), capSub = $('capSub');
  var title = $('title'), titleLine = $('titleLine'), skipBtn = $('skipBtn');
  var tcode = $('tcode'), brandTxt = $('brandTxt');
  var progBar = $('progBar');
  var vStatus = $('vStatus'), vInteg = $('vInteg'), vNeural = $('vNeural');
  var vThreat = $('vThreat'), vTemp = $('vTemp');
  var teleRows = [$('r1'),$('r2'),$('r3'),$('r4'),$('r5')];
  var mask = $('mask'), startBtn = $('startBtn'), replayBtn = $('replayBtn'), muteBtn = $('muteBtn');

  var pBody = $('pBody'), pBelly = $('pBelly'), pEye = $('pEye'), pPupil = $('pPupil');
  var pY = $('pY'), pYCore = $('pYCore');
  var whaleG = $('whaleG'), ringBase = $('ringBase'), speedG = $('speedG');
  var traceBody = $('traceBody'), eyeGlow = $('eyeGlow'), beamGlow = $('beamGlow');
  var corrode = $('corrode'), eyeVeinG = $('eyeVeinG'), eyeInnerG = $('eyeInnerG');
  var eyeRedHalo = $('eyeRedHalo'), pupilCore = $('pupilCore'), pupilHot = $('pupilHot');
  var crackG = $('crackG'), haloG = $('haloG'), veinG = $('veinG');
  var crackFlowG = $('crackFlowG'), veinFlowG = $('veinFlowG');
  var crackFlows = [], veinFlows = [], crackGlows = [], veinGlows = [];
  var shock1 = $('shock1'), shock2 = $('shock2'), shock3 = $('shock3'), shock4 = $('shock4');
  var ringG = $('ringG'), rimG = $('rimG');
  var fireball = $('fireball'), fireball2 = $('fireball2'), rayG = $('rayG');
  var debrisG = $('debrisG'), emberG = $('emberG');
  var dustRing = $('dustRing'), dustRing2 = $('dustRing2');
  var starsEl = $('stars'), radarEl = $('radar'), flareEl = $('flare');
  var rayA = $('rayA'), rayB = $('rayB'), rayC = $('rayC');
  var moteG = $('moteG'), eyeCrease = $('eyeCrease');
  var ambT = 0;            /* 全局时钟：正片结束后继续走，驱动"活着"的呼吸 / 眨眼 */
  var cueSilent = false;   /* 调试 ?play=秒 跳播时，屏蔽已经过去的音效 */

  var cracks = [].slice.call(ODROOT.querySelectorAll('.crack'));
  var veins = [].slice.call(ODROOT.querySelectorAll('.vein'));
  var halos = [], shards = [];

  /* ================= 音频引擎 ================= */
  /* 总线结构：master -> compressor -> destination
     子总线：busSfx(冲击/爆炸) / busMech(机械) / busUi(科技提示)
     Sfx 与 Ui 送混响，Mech 干声更"实" */
  var muted = false, actx = null;
  var master = null, compNode = null, busSfx = null, busMech = null, busUi = null, verbSend = null;
  var droneNodes = [], sharedNoise = null;
  /* 总音量：默认 0.82，可用 ?vol=1.2 现场调（含压缩器保护，不会削波） */
  var MASTER_VOL = (function(){
    var v = parseFloat(ODQ('vol'));
    return (isFinite(v) && v > 0.15 && v < 2.5) ? v : 0.68;
  })();

  function ensureAudio(){
    if(actx) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    actx = new AC();

    /* 压限器：只削偶发峰值，不做整体压缩（阈值必须接近 0dB，
       否则正常信号会被压成一条平线，听感就是"闷且小声"） */
    compNode = actx.createDynamicsCompressor();
    compNode.threshold.value = -4.5;
    compNode.knee.value = 9;
    compNode.ratio.value = 4.5;
    compNode.attack.value = 0.003;
    compNode.release.value = 0.16;
    compNode.connect(actx.destination);

    master = actx.createGain();
    master.gain.value = MASTER_VOL;
    master.connect(compNode);

    /* 混响：噪声脉冲响应，给冲击音加空间尾巴 */
    var irLen = Math.floor(actx.sampleRate * 2.6);
    var ir = actx.createBuffer(2, irLen, actx.sampleRate);
    for(var c=0;c<2;c++){
      var ch = ir.getChannelData(c);
      for(var i=0;i<irLen;i++){
        ch[i] = (Math.random()*2-1) * Math.pow(1 - i/irLen, 2.8) * 0.55;
      }
    }
    var conv = actx.createConvolver(); conv.buffer = ir;
    /* IR 本身是 2.6s 的白噪衰减，全带送出去会额外糊一层"沙"。
       加一级低通把 4.2kHz 以上掐掉，湿度 0.40 → 0.34。 */
    var verbLp = actx.createBiquadFilter(); verbLp.type='lowpass'; verbLp.frequency.value=4200;
    var wet = actx.createGain(); wet.gain.value = 0.34;
    conv.connect(verbLp); verbLp.connect(wet); wet.connect(master);
    verbSend = actx.createGain(); verbSend.gain.value = 0.24;
    verbSend.connect(conv);

    busSfx  = actx.createGain(); busSfx.gain.value  = 1.00;
    busMech = actx.createGain(); busMech.gain.value = 0.82;
    busUi   = actx.createGain(); busUi.gain.value   = 0.62;
    busSfx.connect(master);  busSfx.connect(verbSend);
    busMech.connect(master);
    busUi.connect(master);   busUi.connect(verbSend);

    var nLen = Math.floor(actx.sampleRate * 3);
    sharedNoise = actx.createBuffer(1, nLen, actx.sampleRate);
    var nd = sharedNoise.getChannelData(0);
    for(var k=0;k<nLen;k++) nd[k] = Math.random()*2-1;
  }

  /* ---- 基础音：正弦/锯齿等单音 ---- */
  function tone(freq, dur, type, vol, slideTo, delay, bus){
    if(!actx || muted) return;
    var t = actx.currentTime + (delay||0);
    var o = actx.createOscillator(), g = actx.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, t);
    if(slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(16, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.20, t + 0.010);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || busSfx);
    o.start(t); o.stop(t + dur + 0.05);
  }

  /* ---- 噪声：共享 buffer + 滤波扫频 ---- */
  function noise(dur, vol, type, freq, q, delay, bus, sweepTo, att){
    if(!actx || muted) return;
    var t = actx.currentTime + (delay||0);
    var src = actx.createBufferSource();
    src.buffer = sharedNoise;
    src.loop = true;
    src.playbackRate.value = 0.86 + Math.random()*0.28;
    var f = actx.createBiquadFilter();
    f.type = type || 'highpass';
    f.frequency.setValueAtTime(freq || 3000, t);
    if(sweepTo) f.frequency.exponentialRampToValueAtTime(Math.max(40, sweepTo), t + dur);
    if(q) f.Q.value = q;
    var g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.14, t + (att || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(bus || busSfx);
    src.start(t); src.stop(t + dur + 0.06);
  }

  /* ---- 机械咔哒：装甲棘轮、锁扣、继电器 ---- */
  function click(vol, delay, bright, bus){
    if(!actx || muted) return;
    var t = actx.currentTime + (delay||0);
    var src = actx.createBufferSource(); src.buffer = sharedNoise;
    src.loop = true; src.playbackRate.value = 1.5;
    var f = actx.createBiquadFilter();
    f.type='bandpass'; f.frequency.value = bright || 3000; f.Q.value = 4.5;
    var g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.26, t + 0.0015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    src.connect(f); f.connect(g); g.connect(bus || busMech);
    src.start(t); src.stop(t + 0.10);
    tone((bright || 3000) * 0.55, 0.045, 'square', (vol||0.26)*0.20, null, delay, bus || busMech);
  }

  /* ---- 伺服电机：液压/机械臂伸缩 ---- */
  function servo(dur, vol, f1, f2, delay){
    if(!actx || muted) return;
    var t = actx.currentTime + (delay||0);
    var o = actx.createOscillator(), g = actx.createGain(), f = actx.createBiquadFilter();
    var lfo = actx.createOscillator(), lg = actx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20,f2), t + dur);
    lfo.type='sine'; lfo.frequency.value = 32; lg.gain.value = f1*0.07;
    lfo.connect(lg); lg.connect(o.frequency);
    f.type='lowpass'; f.frequency.setValueAtTime(2400, t); f.Q.value = 3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol||0.15, t + dur*0.22);
    g.gain.setValueAtTime(vol||0.15, t + dur*0.68);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(busMech);
    o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  }

  /* ---- 金属撞击：非谐和泛音堆叠 ---- */
  function metal(vol, delay, base){
    if(!actx || muted) return;
    var b = base || 480, parts = [1, 1.87, 2.71, 3.94, 5.32];
    parts.forEach(function(p,i){
      tone(b*p*(1+(Math.random()-0.5)*0.012), 0.55 - i*0.07,
           'sine', (vol||0.30)/(1 + i*1.15), null, (delay||0)+i*0.004, busSfx);
    });
    noise(0.09, (vol||0.30)*0.55, 'bandpass', b*4.2, 2.2, delay||0, busSfx);
  }


  /* ---- FM 调制音：科技感核心音色（金属钟 / 科幻提示 / 数据脉冲） ----
     调制器频率 = 载波 × ratio，调制指数从 idx 快速衰减到 0，
     听感是「金属撞击 → 纯音」，比单纯方波方正得多 */
  function fm(carF, ratio, idx, dur, vol, delay, bus, slideTo){
    if(!actx || muted) return;
    var t = actx.currentTime + (delay||0);
    var c = actx.createOscillator(), m = actx.createOscillator();
    var mg = actx.createGain(), g = actx.createGain();
    c.type = 'sine'; m.type = 'sine';
    c.frequency.setValueAtTime(carF, t);
    if(slideTo) c.frequency.exponentialRampToValueAtTime(Math.max(18, slideTo), t + dur);
    m.frequency.setValueAtTime(carF * ratio, t);
    if(slideTo) m.frequency.exponentialRampToValueAtTime(Math.max(18, slideTo*ratio), t + dur);
    mg.gain.setValueAtTime(carF * idx, t);
    mg.gain.exponentialRampToValueAtTime(Math.max(0.6, carF * idx * 0.035), t + dur * 0.85);
    m.connect(mg); mg.connect(c.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    c.connect(g); g.connect(bus || busUi);
    c.start(t); m.start(t);
    c.stop(t + dur + 0.05); m.stop(t + dur + 0.05);
  }

  /* ---- 穿梭 whoosh：高 Q 带通噪声扫频（空气被撕开的质感） ---- */
  function whoosh(dur, f1, f2, vol, delay, bus, q){
    if(!actx || muted) return;
    var t = actx.currentTime + (delay||0);
    var src = actx.createBufferSource();
    src.buffer = sharedNoise; src.loop = true;
    src.playbackRate.value = 0.9 + Math.random()*0.2;
    var f = actx.createBiquadFilter();
    f.type = 'bandpass'; f.Q.value = q || 8;
    f.frequency.setValueAtTime(f1, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(60, f2), t + dur);
    var g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.16, t + dur*0.42);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(bus || busSfx);
    src.start(t); src.stop(t + dur + 0.06);
  }

  /* ---- 数字故障：极短随机跳频，模拟数据损坏 / 机器码 ---- */
  function glitch(n, vol, delay, bus){
    if(!actx || muted) return;
    var d0 = delay || 0, v = vol || 0.10;
    for(var i=0;i<n;i++){
      var d = d0 + i*(0.018 + Math.random()*0.042);
      var fq = 1400 + Math.random()*6000;
      tone(fq, 0.014 + Math.random()*0.020, 'square',
           v*(0.25 + Math.random()*0.7), fq*(0.45 + Math.random()*1.1), d, bus || busUi);
      if(Math.random() < 0.45) noise(0.018, v*0.55, 'highpass', 6800, 0.7, d, bus || busUi);
    }
  }

  /* ---- 充能：三层微失谐锯齿 + 滤波器开合 + 高频空气层 ----
     这是"能量在蓄积"最标准的声音写法，靠滤波器开合而非音高变化 */
  function powerup(dur, f1, f2, vol, delay, bus){
    if(!actx || muted) return;
    var t = actx.currentTime + (delay||0), v = vol || 0.16;
    [0, 0.7, -0.6, 1.9].forEach(function(dt, i){
      var o = actx.createOscillator(), f = actx.createBiquadFilter(), g = actx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f1*(1 + dt*0.012), t);
      o.frequency.exponentialRampToValueAtTime(f2*(1 + dt*0.012), t + dur);
      f.type = 'lowpass'; f.Q.value = 7;
      f.frequency.setValueAtTime(320 + i*120, t);
      f.frequency.exponentialRampToValueAtTime(2600 + i*1400, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v/(1 + i*0.85), t + dur*0.78);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(f); f.connect(g); g.connect(bus || busSfx);
      o.start(t); o.stop(t + dur + 0.05);
    });
    whoosh(dur, 700, 8200, v*0.75, delay, bus || busSfx, 4);
  }

  /* ---- 高频尖啸：警报 / 撕裂，短促刺耳但只一瞬 ---- */
  function stinger(f1, f2, dur, vol, delay, bus){
    if(!actx || muted) return;
    var t = actx.currentTime + (delay||0);
    var o = actx.createOscillator(), g = actx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(60, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || busUi);
    o.start(t); o.stop(t + dur + 0.05);
  }

  /* ---- 金属共鸣环：装甲锁扣专用，非谐和泛音 + 高通瞬态 ---- */
  function metalRing(vol, delay, base, bus){
    if(!actx || muted) return;
    var b = base || 620;
    [1, 2.43, 3.61, 5.18, 7.32, 9.71].forEach(function(p, i){
      fm(b*p*(1 + (Math.random()-0.5)*0.008), 1.41, 2.2,
         0.42 - i*0.048, (vol||0.24)/(1 + i*1.35), (delay||0) + i*0.003, bus || busMech);
    });
    noise(0.05, (vol||0.24)*0.7, 'highpass', 7200, 0.7, delay||0, bus || busMech);
  }

  /* ---- 爆炸：sub 低频 + 冲击体 + 金属层 + 碎屑群 ---- */
  function boom(scale, delay){
    if(!actx || muted) return;
    var s = scale || 1, d = delay || 0;
    var t = actx.currentTime + d;
    var o = actx.createOscillator(), g = actx.createGain(), sh = actx.createWaveShaper();
    var curve = new Float32Array(1024);
    for(var i=0;i<1024;i++){ var x = i/512 - 1; curve[i] = Math.tanh(x*2.4); }
    sh.curve = curve; sh.oversample = '2x';
    o.type = 'sine';
    o.frequency.setValueAtTime(118*s, t);
    o.frequency.exponentialRampToValueAtTime(22, t + 1.45);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.95*s, t + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
    o.connect(sh); sh.connect(g); g.connect(busSfx);
    o.start(t); o.stop(t + 2.0);

    noise(0.34, 0.70*s, 'lowpass', 1500, 0.9, d, busSfx, 170, 0.004);
    /* 高频瞬态：这一层决定"炸得脆不脆"，只有低频会显得闷 */
    noise(0.055, 0.52*s, 'highpass', 5200, 0.7, d, busSfx, 1200, 0.002);
    metal(0.32*s, d + 0.012, 320 + Math.random()*90);
    /* 金属撕裂层 */
    for(var q=0;q<3;q++){
      fm(180 + q*260, 2.71, 3.4, 0.55 - q*0.11, 0.10*s/(1+q*0.6), d + 0.01 + q*0.02, busSfx, 60);
    }
    /* 空气撕开：从中心向外的高频扫 */
    whoosh(0.30, 9000, 700, 0.30*s, d, busSfx, 3);
    for(var k=0;k<9;k++){
      noise(0.05 + Math.random()*0.13, 0.09 + Math.random()*0.15, 'bandpass',
            900 + Math.random()*4200, 2.6, d + 0.10 + Math.random()*0.85, busSfx);
    }
  }

  /* ---- 蓄力：噪声+音高上扫 ---- */
  function riser(dur, v1, v2){
    if(!actx || muted) return;
    var t = actx.currentTime;
    var o = actx.createOscillator(), f = actx.createBiquadFilter(), g = actx.createGain();
    o.type='sawtooth';
    o.frequency.setValueAtTime(v1, t);
    o.frequency.exponentialRampToValueAtTime(v2, t+dur);
    f.type='lowpass'; f.frequency.setValueAtTime(300,t);
    f.frequency.exponentialRampToValueAtTime(6000,t+dur); f.Q.value=6;
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(0.20,t+dur*0.74);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(f); f.connect(g); g.connect(busSfx);
    o.start(t); o.stop(t+dur+0.05);
    noise(dur, 0.085, 'bandpass', 1400, 1.2, 0, busSfx, 5200);
  }

  /* ---- 心跳：双跳低频 ---- */
  function heartbeat(vol, delay){
    var d = delay || 0;
    tone(58, 0.22, 'sine', vol||0.34, 40, d, busSfx);
    tone(52, 0.26, 'sine', (vol||0.34)*0.72, 36, d+0.20, busSfx);
  }

  /* ---- 环境底噪：低频嗡鸣 + 空气层 ---- */
  function startPad(){
    if(!actx || droneNodes.length) return;
    var t = actx.currentTime;
    [41.2, 55, 82.4].forEach(function(fr,i){
      var o = actx.createOscillator(), g = actx.createGain(), f = actx.createBiquadFilter();
      o.type = i===2 ? 'sine' : 'sawtooth';
      o.frequency.value = fr;
      f.type='lowpass'; f.frequency.value = 150 + i*50;
      var base = i===2 ? 0.105 : 0.070;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(base, t + 1.8);
      o.connect(f); f.connect(g); g.connect(master);
      o.start(t);
      droneNodes.push({o:o, g:g, base:base, fr:fr, mul:1});
    });
    var src = actx.createBufferSource(); src.buffer = sharedNoise; src.loop = true;
    /* 空气层：必须窄带 + 低通。
       原来是 bandpass 620Hz / Q0.6 —— Q 这么低等于整段白噪透过去，
       听感就是一层持续"嘶"，而且正压在 600Hz 人声频段上，底噪感极重。
       现在 Q 2.4 收窄到 380Hz，再过一级 760Hz 低通，音量降到 0.010。 */
    var nf = actx.createBiquadFilter(); nf.type='bandpass'; nf.frequency.value=380; nf.Q.value=2.4;
    var nlp = actx.createBiquadFilter(); nlp.type='lowpass'; nlp.frequency.value=760; nlp.Q.value=0.5;
    var ng = actx.createGain();
    ng.gain.setValueAtTime(0.0001,t);
    ng.gain.linearRampToValueAtTime(0.010, t + 2.2);
    src.connect(nf); nf.connect(nlp); nlp.connect(ng); ng.connect(master); src.start(t);
    droneNodes.push({o:src, g:ng, base:0.010, fr:0, mul:0});
  }
  function stopPad(){
    if(!actx) return;
    droneNodes.forEach(function(n){
      try{
        n.g.gain.cancelScheduledValues(actx.currentTime);
        n.g.gain.setValueAtTime(n.g.gain.value, actx.currentTime);
        n.g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime+0.5);
        n.o.stop(actx.currentTime+0.6);
      }catch(e){}
    });
    droneNodes = [];
  }
  /* 底噪随剧情"升温"：音高与音量同步上行 */
  function setDrone(mul, gain){
    if(!actx) return;
    var t = actx.currentTime;
    droneNodes.forEach(function(n){
      try{
        if(n.fr){ n.o.frequency.setTargetAtTime(n.fr*mul, t, 0.6); }
        n.g.gain.setTargetAtTime(n.base*(gain||1), t, 0.6);
      }catch(e){}
    });
  }

  /* ---- 第一爆：玻璃碎裂（要响、要"裂开"）----------------------------
     三段结构：① 崩开的一瞬（两层高频爆点，只有"啪"没有"咚"）
              ② 裂纹沿着玻璃跑（9 个极短的高频脉冲由密到疏，这就是"裂开"的听感）
              ③ 碎片向外散（40 颗带通颗粒）+ 玻璃片还在颤的余响 */
  function glassBreak(vol, delay){
    if(!actx || muted) return;
    var v = vol || 1, d = delay || 0;

    /* ① 崩开的一瞬：极短极硬的高频爆点。
          attack 压到 0.9ms，只留"啪"的锐度，一点"咚"都不给 */
    noise(0.055, 0.60*v, 'highpass', 3200, 0.55, d,         busSfx, 2600, 0.0009);
    noise(0.155, 0.34*v, 'highpass', 9000, 0.60, d + 0.004, busSfx, 6000, 0.0008);

    /* ② 玻璃"哗啦"主体（这一爆的灵魂）：58 颗极短颗粒，
          前 0.44 秒内呈指数密布，越大片的碎得越早 —— 这才是"整块碎成一片"的听感。
          全部走 busSfx（gain 1.0），比原来走 busUi（0.62）响一倍多 */
    for(var i=0;i<58;i++){
      var k  = i/58;
      var dl = d + 0.006 + Math.pow(Math.random(), 1.7)*0.44;
      var fr = 3200 + Math.random()*8600*(1 - 0.35*k);
      noise(0.008 + Math.random()*0.020, (0.150 - 0.055*k)*v,
            'bandpass', fr, 14 + Math.random()*16, dl, busSfx);
    }

    /* ③ 玻璃片共振：非谐和泛音组（玻璃的模态频率不是整数倍）。
          这是"这是玻璃"的身份音 —— 没有它，再多的噪声也只是"沙" */
    [2480, 3310, 4620, 5890, 7150, 8840, 10420].forEach(function(fr,i){
      var det = 1 + (Math.random()-0.5)*0.024;
      tone(fr*det, 0.18 + i*0.052, 'sine',
           (0.135/(1 + i*0.42))*v, fr*0.86, d + i*0.003, busSfx);
      tone(fr*det*1.004, (0.18 + i*0.052)*0.7, 'triangle',
           (0.040/(1 + i*0.5))*v, fr*0.80, d + i*0.003 + 0.004, busUi);
    });

    /* ④ 只给一点点落地重量，绝不拖成鼓点 */
    tone(92, 0.10, 'sine', 0.13*v, 58, d, busSfx);

    /* ⑤ 碎片落地"叮叮当当"：0.48~1.35 秒，稀疏、清脆、越来越远 */
    for(var j=0;j<11;j++){
      var kk  = j/11;
      var dl2 = d + 0.48 + Math.pow(kk, 0.85)*0.86 + Math.random()*0.05;
      var fr2 = 2200 + Math.random()*5200;
      noise(0.014 + Math.random()*0.02, (0.075 - 0.045*kk)*v,
            'bandpass', fr2, 16 + Math.random()*14, dl2, busSfx);
      if(j%3 === 0){
        tone(fr2*0.72, 0.20 + Math.random()*0.16, 'sine',
             (0.052 - 0.030*kk)*v, fr2*0.66, dl2 + 0.006, busUi);
      }
    }
  }

  /* ---- 第二爆：过载撕裂 ----------------------------------------------
     这一爆对应的画面是"限制器被撑爆、外骨骼结构崩断"，所以不走冲击波，
     走"金属被硬撕开 + 内部能量炸出来"：
     尖锐起爆 → 锯齿下坠撕裂 → 十四道电弧 → FM 金属爆钟 → 次低频体量 → 断口长尾 */
  function impactBurst(vol, delay){
    if(!actx || muted) return;
    var v = vol || 1, d = delay || 0;

    /* 起爆瞬态：三层叠出"炸开"那一下 —— 极高频的硬、中频的宽、低频的推。
       "强烈"靠瞬态对比，不靠堆数量 */
    noise(0.045, 0.55*v, 'highpass', 10500, 0.70, d,         busSfx, 6500, 0.0008);
    noise(0.075, 0.50*v, 'bandpass', 8800,  1.20, d + 0.002, busSfx, 5200, 0.0012);
    noise(0.030, 0.42*v, 'lowpass',  14000, 0.70, d + 0.001, busSfx, 3000, 0.0009);

    /* 结构撕裂：三层锯齿硬撕开，一路下坠，第三层更低更厚 */
    tone(230, 0.95, 'sawtooth', 0.19*v, 32, d + 0.005, busSfx);
    tone(150, 1.35, 'sawtooth', 0.15*v, 28, d + 0.008, busSfx);
    tone(96,  1.30, 'triangle', 0.26*v, 38, d + 0.012, busSfx);

    /* 电弧：二十道高频爆点，每颗更短，密但不糊成一片 */
    for(var i=0;i<20;i++){
      var k = i/20;
      noise(0.014 + Math.random()*0.022, (0.22 - 0.13*k)*v, 'bandpass',
            4800 + Math.random()*9000, 8 + Math.random()*9,
            d + 0.008 + Math.pow(k, 0.65)*0.60, busSfx, null, 0.0010);
    }

    /* 宽频冲击体：扑面而来的推力，比 V6 更宽更长 */
    noise(0.78, 0.46*v, 'lowpass',  9200, 0.85, d,         busSfx, 190, 0.0025);
    noise(0.42, 0.26*v, 'bandpass', 1700, 0.90, d + 0.004, busSfx, 380, 0.0030);

    /* 金属爆钟：FM 打出"结构崩断"的硬质感，不是鼓；再加一层高的做"崩"的碎响 */
    fm(360, 1.41, 3.80, 0.90, 0.30*v, d,        busSfx, 92);
    fm(720, 2.17, 2.20, 0.34, 0.14*v, d + 0.030, busSfx, 180);

    /* 次低频体量：更低、更长、更厚 —— 这一爆"更强烈"主要靠这里 */
    tone(62, 2.10, 'sine',     0.48*v, 26, d + 0.008, busSfx);
    tone(41, 2.80, 'triangle', 0.26*v, 22, d + 0.026, busSfx);
    tone(31, 1.60, 'sine',     0.18*v, 20, d + 0.050, busSfx);

    /* 限制器崩断：上扫被一刀切断，断口两段 */
    tone(64, 0.26, 'sawtooth', 0.14*v, 920, d + 0.006, busSfx);
    noise(0.045, 0.30*v, 'highpass', 7000, 0.8, d + 0.30, busSfx, null, 0.0015);
    noise(0.028, 0.22*v, 'highpass', 9000, 0.9, d + 0.62, busSfx, null, 0.0015);

    /* 断口长尾：空气回流，把力度变成体量 */
    noise(2.20, 0.085*v, 'lowpass', 900, 0.7, d + 0.50, busSfx, 150, 0.34);
  }

  /* ---- 能量注入：一节比一节强的脉冲递进（方案 C 定版）----------------
     窗口 5.60 → 9.95 共 4.35 秒，切成 4 节、每节 1.0875 秒。
     脉冲密度 2.2 → 3.2 → 4.4 → 6.2 次/秒，音量与音高逐节抬升；
     最后一颗正好落在 9.95 前 0.12 秒，充当起爆的引信。
     底下一层锯齿从 52Hz 爬到 118Hz，把 4 节串成一条完整的上升曲线 ——
     这也是敢删掉原来两段 riser 的原因：上升只留这一条，不打架。 */
  function energyCharge(delay){
    if(!actx || muted) return;
    var d = delay || 0;
    var STAGE = 1.0875, RATE = [2.2, 3.2, 4.4, 6.2], SPAN = STAGE*4;
    var t0 = actx.currentTime + d;

    /* 底层 1：52→118Hz 锯齿，给体量和"往上顶"的走向 */
    var o1 = actx.createOscillator(), f1 = actx.createBiquadFilter(), g1 = actx.createGain();
    o1.type = 'sawtooth';
    o1.frequency.setValueAtTime(52, t0);
    o1.frequency.exponentialRampToValueAtTime(118, t0 + SPAN);
    f1.type = 'lowpass'; f1.Q.value = 1.1;
    f1.frequency.setValueAtTime(380, t0);
    f1.frequency.exponentialRampToValueAtTime(2200, t0 + SPAN);
    g1.gain.setValueAtTime(0.0001, t0);
    g1.gain.exponentialRampToValueAtTime(0.102, t0 + 0.45);
    g1.gain.setValueAtTime(0.102, t0 + SPAN - 0.14);
    g1.gain.exponentialRampToValueAtTime(0.0001, t0 + SPAN);
    o1.connect(f1); f1.connect(g1); g1.connect(busSfx);
    o1.start(t0); o1.stop(t0 + SPAN + 0.06);

    /* 底层 2：高八度 104→236Hz。笔记本/手机喇叭放不出 52Hz，
       这一层才是"听得见"的存在感 —— V8 觉得"太小"主要就是缺这一层 */
    var o2 = actx.createOscillator(), f2 = actx.createBiquadFilter(), g2 = actx.createGain();
    o2.type = 'sawtooth';
    o2.frequency.setValueAtTime(104, t0);
    o2.frequency.exponentialRampToValueAtTime(236, t0 + SPAN);
    f2.type = 'lowpass'; f2.Q.value = 1.0;
    f2.frequency.setValueAtTime(900, t0);
    f2.frequency.exponentialRampToValueAtTime(3200, t0 + SPAN);
    g2.gain.setValueAtTime(0.0001, t0);
    g2.gain.exponentialRampToValueAtTime(0.068, t0 + 0.55);
    g2.gain.setValueAtTime(0.068, t0 + SPAN - 0.14);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + SPAN);
    o2.connect(f2); f2.connect(g2); g2.connect(busSfx);
    o2.start(t0); o2.stop(t0 + SPAN + 0.06);

    /* 4 节脉冲：密度、音量、音高同步递增（音量约为 V8 的 1.9 倍）。
       第 4 节只放 6 颗，最后一颗落在 9.67 秒；
       9.67 → 9.95 故意留 0.28 秒空白 —— 让那声"警告咚"独自砸下来 */
    for(var i=0;i<4;i++){
      var lv = i/3, base = d + i*STAGE;
      var n = (i === 3) ? 3 : Math.round(STAGE * RATE[i]);   /* 第4节只到 9.19，后面交给警告三连 */
      for(var k=0;k<n;k++){
        var s0 = base + (k / RATE[i]);
        var amp = 0.182 + 0.100*lv;
        noise(0.060 + 0.010*i, amp, 'lowpass', 1500 + 780*i, 240, s0, busSfx, null, 0.003);
        tone(96 + i*10,  0.16, 'sine',     amp*1.05, 42, s0, busSfx);
        tone(192 + i*20, 0.13, 'triangle', amp*0.55, 84, s0, busSfx);
        click(0.085 + 0.055*lv, s0, 3800 + 700*i, busSfx);
      }
    }
  }

  /* ---- 第二爆（新）：电涌警告炸开 -------------------------------------
     东哥指定：用方案 C 最后那个"警告声"的性格替代原来的爆破声。
     骨架就是 C 的脉冲音色 —— 4200 带通噪声 + 2100/3150 方波"嘀" + 132→40 急降，
     原样放大成三层，再叠体量与长尾，
     让它同时具备"警告"的脸和"爆炸"的力。
     ?boom=orig 可一键回退到 V7 的过载撕裂；
     ?boom=raw  只保留警告头本身（不加体量），用来对比"字面版"和"加强版"。 */
  var BOOM_MODE = (function(){
    try{ return (ODQ('boom') || 'sample').toLowerCase(); }
    catch(e){ return 'sample'; }
  })();

  /* ================= 第二爆 = 东哥剪映里剪出来的真实素材 =================
     1.416 秒、44.1k、单声道，以 base64 内嵌（<script id="boomData">），
     所以成品仍然是单文件、离线、双击可播，不依赖任何外部文件。
     不靠帧触发：start() 里算出"画面 t=0 对应的音频时刻 a0"，把素材直接排在
     a0+9.95 —— 卡点是采样级的，不会被 rAF 的 16ms 抖动带偏。 */
  var boomBuf = null, boomPending = false, boomSrc = null;
  var BOOM_AT = 9.95;                    /* 第二爆的时间点，与画面闪白同帧 */
  /* 素材本身比旧 impactBurst 低约 3dB（RMS），这里补 1.35（+2.6dB），
     ?bg=1.0 可以回退成素材原样、?bg=1.6 再响一点 */
  var BOOM_GAIN = (function(){
    var v = parseFloat(ODQ('bg'));
    return (isFinite(v) && v > 0.2 && v < 3.0) ? v : 1.35;
  })();
  var SAMPLE_ON = (BOOM_MODE === 'sample' || BOOM_MODE === 'mix');
  var PIP_ON = (function(){
    try{ return ODQ('pips') !== '0'; }
    catch(e){ return true; }
  })();

  function loadBoom(){
    if(boomBuf || boomPending || !actx || !SAMPLE_ON) return;
    boomPending = true;
    /* 素材从插件路由拉，不再内嵌 base64 —— 省掉 160KB 解析，
       wav 而不是 mp3：mp3 编码器会在头部塞 20~50ms 静音，卡点会整体后移。 */
    try{
      fetch(OD_BOOM_URL).then(function(r){
        return r.ok ? r.arrayBuffer() : null;
      }).then(function(ab){
        if(!ab){ boomPending = false; ODROOT.setAttribute('data-boom','404'); return; }
        actx.decodeAudioData(ab,
          function(buf){ boomBuf = buf; boomPending = false; ODROOT.setAttribute('data-boom','ok:'+Math.round(buf.duration*1000)+'ms'); if(playing) scheduleBoom(); },
          function(){ boomPending = false; ODROOT.setAttribute('data-boom','decode-fail'); });
      }).catch(function(){ boomPending = false; ODROOT.setAttribute('data-boom','fetch-fail'); });
    }catch(e){ boomPending = false; }
  }

  function stopBoom(){
    if(boomSrc){ try{ boomSrc.stop(); }catch(e){} boomSrc = null; }
  }

  function scheduleBoom(){
    if(!actx || !boomBuf || !SAMPLE_ON || muted || cueSilent) return;
    stopBoom();
    if(!playing) return;
    var pic = (performance.now() - t0) / 1000 * OD_SPEED;      /* 画面已经走到第几秒 */
    if(pic > BOOM_AT - 0.02) return;                /* 已过爆炸点，不再补 */
    var a0 = actx.currentTime - pic;                /* 画面 t=0 对应的音频时刻 */
    var when = a0 + BOOM_AT;
    if(when < actx.currentTime + 0.01) when = actx.currentTime + 0.01;
    var src = actx.createBufferSource();
    src.buffer = boomBuf;
    var g = actx.createGain();
    g.gain.value = BOOM_GAIN;
    src.connect(g); g.connect(master);   /* 不送混响：保留素材本身的空间感 */
    src.start(when);
    boomSrc = src;
  }

  /* ---- 单颗工业警告（C 的第 4 节音色，原样复刻 + "嘟"给足）----------
     东哥指认的就是 C 里 5.50 / 5.67 / 5.83 这三颗。
     一颗里面四个成分：
       ① 低通噪声 3000→260   （气息，嘶）
       ② 正弦 126→44 下滑    （低沉的"咚"）
       ③ 三角 252→84         （中八度，给小喇叭存在感）
       ④ 4200 带通 + 2100 方波（那声"嘟"，45ms）
     V9 错在把 ④ 压到 0.085 塞进 busUi 底下；这里 ④ 走主母线、音量与 ① 齐平。 */
  function warnPip(delay, amp){
    if(!actx || muted) return;
    var d = delay || 0, a = amp || 0.28;
    noise(0.060, a,        'lowpass',  3000, 260, d, busSfx, null, 0.003);
    tone(126, 0.16, 'sine',     a*1.05, 44, d,        busSfx);
    tone(252, 0.13, 'triangle', a*0.55, 84, d,        busSfx);
    /* ④ 那声"嘟" —— 这次不许被埋 */
    noise(0.032, a*0.95, 'bandpass', 4200, 4.5, d,        busSfx, null, 0.0015);
    tone(2100, 0.048, 'square', a*0.34, null, d,          busSfx);
    noise(0.022, a*0.42, 'bandpass', 6800, 6.0, d + 0.002, busSfx, null, 0.0010);
  }

  /* ---- 只要那声"嘟"（不带宽频噪声），专门叠在爆炸音头上 -------------
     C 的一颗脉冲里，"嘟"是 4200 带通 + 2100 方波，45 毫秒。
     这里剥掉低频成分单独用，音量给足，保证在 0.68 的爆炸峰顶上还听得见。 */
  function duAt(delay, amp){
    if(!actx || muted) return;
    var d = delay || 0, a = amp || 0.42;
    noise(0.040, a,          'bandpass', 4200, 4.5, d,        busSfx, 3000, 0.0012);
    tone(2100, 0.070, 'square', a*0.62, 1560, d,              busSfx);
    noise(0.026, a*0.55, 'bandpass', 6800, 6.0, d + 0.002,    busSfx, 4400, 0.0010);
  }

  function warnBurst(vol, delay, raw){
    if(!actx || muted) return;
    var v = vol || 1, d = delay || 0;

    /* ① 音头 = C 最后那声"工业警告咚"本身：
          低频急坠（132→32）+ 低通噪声从 3600 砸到 170。
          它就是卡在 9.95 爆炸那一瞬间的那一下，必须是全曲最低最沉的一击。
          V8 错在把"嘀"当主体 —— 这版把"咚"放回主体，"嘀"只留一丝锐度 */
    noise(0.55, 0.50*v, 'lowpass', 3600, 0.7, d, busSfx, 170, 0.0020);
    tone(132, 0.45, 'sine',     0.62*v, 32, d,        busSfx);
    tone(74,  1.10, 'triangle', 0.32*v, 24, d + 0.004, busSfx);

    /* ② 那声"嘟" —— 和 ① 的"咚"齐平，不再是被埋掉的 0.085。
          这就是东哥指认的 C 里 5.5~6.0 那声工业提示警告的核心 */
    noise(0.050, 0.58*v, 'bandpass', 4200, 4.5, d,         busSfx, 3000, 0.0012);
    tone(2100, 0.085, 'square', 0.38*v, 1560, d,           busSfx);
    noise(0.030, 0.32*v, 'bandpass', 6800, 6.0, d + 0.002, busSfx, 4400, 0.0010);

    if(!raw){
      /* ③ 体量：三层次低频，把"敲一下"撑成"砸下来" */
      tone(62, 2.10, 'sine',     0.46*v, 26, d + 0.010, busSfx);
      tone(41, 2.80, 'triangle', 0.26*v, 22, d + 0.030, busSfx);
      tone(29, 1.90, 'sine',     0.18*v, 18, d + 0.050, busSfx);

      /* ④ 炸开的宽度：极短的高频，只补一点点"炸"的锐 */
      noise(0.045, 0.32*v, 'highpass', 9500, 0.6, d + 0.001, busSfx, 5000, 0.0010);

      /* ⑤ 电弧：8 道，点到为止，别把它拉回"撕裂" */
      for(var i=0;i<8;i++){
        var k = i/8;
        noise(0.016 + Math.random()*0.022, (0.14 - 0.07*k)*v, 'bandpass',
              5200 + Math.random()*6500, 9 + Math.random()*8,
              d + 0.010 + Math.pow(k, 0.65)*0.40, busSfx, null, 0.0010);
      }

      /* ⑥ 金属钟：低一点，给"结构崩断"的硬 */
      fm(300, 1.41, 3.2, 0.80, 0.20*v, d, busSfx, 82);
    }

    /* ⑦ 长尾：低频回流兜底 + 一丝警告余响 */
    noise(2.40, 0.078*v, 'lowpass', 860, 0.7, d + 0.45, busSfx, 140, 0.36);
    tone(2600, 0.70, 'sine', 0.018*v, 2380, d + 0.060, busUi);
  }

  /* ================= 英文旁白：女声 AI 念系统指令 =================
     直接念指令本身（Instruction. xxx），用浏览器原生语音合成，
     优先挑清亮利落的英文女声（Google UK Female / Aria / Jenny / Zira…）；
     没有可用语音时静默降级，字幕照常显示，不干扰其它音效 */
  /* 铁律：html 必须把 txt 的每个词都显示出来 —— 念什么就写什么。
     旧版第一句 txt 是 'Instruction. Standby.'，html 只写了 'Standby.'，
     所以"声音里有 Instruction、左下角没有"，这一版补回来。 */
  var VO_LINES = [
    { t: 0.72,  txt:'Instruction. Standby.',
      html:'<b>Instruction.</b> Standby.' },
    { t: 2.05,  txt:'Intrusion detected.',
      html:'<b>Intrusion</b> detected.' },
    { t: 3.10,  txt:'Armor breach.',
      html:'<b>Armor breach.</b>' },
    { t: 6.62,  txt:'Assimilation in progress.',
      html:'<b>Assimilation</b> in progress.' },
    { t: 10.30, txt:'Overdrive unlocked.',
      html:'<b>Overdrive unlocked.</b>' },
    { t: 12.18, txt:'Host assimilated.',
      html:'<b>Host assimilated.</b>' },
    /* 结尾这句补上主语：DeepSeek Harness */
    { t: 13.62, txt:'DeepSeek Harness. Overdrive online.',
      html:'<b>DeepSeek Harness.</b> Overdrive online.' }
  ];
  var synth = window.speechSynthesis || null;
  var voVoice = null, voLine = null, voTxt = null, voIdx = -1;

  /* 挑音色：要的是"干净利落"，所以偏好清亮、齿音清楚的英文女声，
     英式发音（en-GB）比美式更利落，神经/自然音色再往上加一档 */
  function scoreVoice(v){
    var n = (v.name || '').toLowerCase(), lg = (v.lang || '').toLowerCase(), sc = 0;
    if(lg.indexOf('en') === 0) sc += 40;
    if(lg.indexOf('en-gb') === 0 || lg.indexOf('en-uk') === 0) sc += 14;
    if(/female|woman|zira|aria|jenny|samantha|michelle|hazel|susan|serena|victoria|karen|moira|tessa|fiona|ava|emma|nicky|eva|lily|linda|sonia|libby|natasha/.test(n)) sc += 48;
    if(/google uk english female|google us english/.test(n)) sc += 30;
    if(/natural|neural|premium|enhanced/.test(n)) sc += 18;
    if(/male|david|mark|george|daniel|alex|fred|tom|guy|ryan|brian/.test(n)) sc -= 34;
    if(/^zh|chinese|mandarin|cantonese/.test(lg)) sc -= 70;
    return sc;
  }
  function pickVoice(){
    if(!synth || !synth.getVoices) return null;
    var list = synth.getVoices() || [];
    if(!list.length) return null;
    var best = null, bs = -999;
    for(var i=0;i<list.length;i++){
      var sc = scoreVoice(list[i]);
      if(sc > bs){ bs = sc; best = list[i]; }
    }
    /* 有英文女声就用；系统里实在没有，也退而用默认声音把英文念出来（带口音好过没有） */
    return best;
  }
  function initVoice(){
    if(!synth) return;
    /* ?voice=名字片段 可以手动钉住某个音色，方便在真机上挑一个最顺耳的 */
    var want = '';
    try{ want = (ODQ('voice') || '').toLowerCase(); }catch(e){}
    if(want && synth.getVoices){
      var list = synth.getVoices() || [];
      for(var i=0;i<list.length;i++){
        if((list[i].name || '').toLowerCase().indexOf(want) >= 0){ voVoice = list[i]; break; }
      }
    }
    if(!voVoice) voVoice = pickVoice();
    if(!voVoice && synth.addEventListener){
      synth.addEventListener('voiceschanged', function(){ voVoice = pickVoice(); });
    }
  }
  function showVO(i){
    if(!voLine || !voTxt) return;
    voIdx = i;
    voTxt.innerHTML = VO_LINES[i].html;
    voLine.classList.add('on');
  }
  /* 旁白说话时把冲击/机械总线轻轻压一点（约 -3.5dB），保证人声听得清，
     说完立刻回到原音量，不改变音效本身的听感 */
  function duckBuses(on){
    if(!actx || !busSfx || !busMech) return;
    var t = actx.currentTime;
    try{
      busSfx.gain.cancelScheduledValues(t);
      busMech.gain.cancelScheduledValues(t);
      busSfx.gain.setTargetAtTime(on ? 0.64 : 1.00, t, 0.10);
      busMech.gain.setTargetAtTime(on ? 0.55 : 0.82, t, 0.10);
    }catch(e){}
  }
  /* ---- 旁白队列（相对同步的核心）----------------------------------
     旧版每句到点就 synth.cancel() 掐掉上一句，所以"上一句没念完就被截断"。
     现在改成排队：上一句的 onend 之后才开口念下一句，任何一句都不会被切。
     字幕在真正开口那一刻才亮 —— 声音和字幕因此永远严丝合缝，
     而句子与画面相位之间允许有零点几秒的偏移，这就是"相对同步"。 */
  var voQ = [], voBusy = false, voRel = null, voSpeaking = false;

  function voFinish(){
    voBusy = false; voSpeaking = false;
    setTimeout(function(){ voPump(); }, 150);   /* 句间留一口气，别黏在一起 */
  }

  function voPump(){
    if(voBusy) return;
    if(!voQ.length) return;
    voBusy = true; voSpeaking = true;
    var i = voQ.shift();
    showVO(i);            /* 字幕和声音同刻出现 */
    speakVO(i, voFinish);
  }

  function speakVO(i, done){
    var done_ = done || function(){};
    var ln = VO_LINES[i];
    if(!ln){ done_(); return; }
    var ended = false;
    function fin(){
      if(ended) return;
      ended = true;
      if(voRel){ clearTimeout(voRel); voRel = null; }
      if(voLine) voLine.classList.remove('live');
      duckBuses(false);
      setTimeout(done_, 110);
    }
    var words = ln.txt.split(/\s+/).length;

    /* 静音或没有语音引擎：不出声，但按估算时长把字幕挂住，节奏不塌 */
    if(!synth || muted){
      if(voLine) voLine.classList.add('live');
      voRel = setTimeout(fin, 620 + words*300);
      return;
    }
    try{
      var u = new SpeechSynthesisUtterance(ln.txt);
      if(voVoice){ u.voice = voVoice; u.lang = voVoice.lang || 'en-US'; }
      else { u.lang = 'en-US'; }
      u.rate = OD_VOICE_RATE;      /* 语速：1.02 是"播报"档，设置页可改 */
      u.pitch = OD_VOICE_PITCH;    /* 音调：压低一点更冷静 */
      u.volume = 1;
      u.onstart = function(){ if(voLine) voLine.classList.add('live'); duckBuses(true); };
      u.onend = fin;
      u.onerror = fin;
      /* 看门狗：语音引擎不回调（无头浏览器 / 无声卡）时自动放行，队列绝不卡死。
         上限给得很宽（每词 700ms + 2.4s），正常语音永远碰不到，不会误切 */
      voRel = setTimeout(fin, 2400 + words*700);
      synth.speak(u);
    }catch(e){ fin(); }
  }

  /* ================= 工具 ================= */
  function clamp01(v){ return v<0?0:(v>1?1:v); }
  function seg(t,a,b){ return clamp01((t-a)/(b-a)); }
  function easeOut(p){ return 1-Math.pow(1-p,3); }
  function easeIn(p){ return p*p*p; }
  function easeInOut(p){ return p<0.5 ? 4*p*p*p : 1-Math.pow(-2*p+2,3)/2; }
  function pad2(n){ return (n<10?'0':'')+n; }

  /* ================= 构建 ================= */
  function buildSpectrum(el, count){
    var html = '';
    for(var i=0;i<count;i++){
      var dur = (1.3 + Math.random()*1.9).toFixed(2);
      var del = (-Math.random()*3).toFixed(2);
      html += '<i style="animation-duration:'+dur+'s;animation-delay:'+del+'s"></i>';
    }
    el.innerHTML = html;
  }
  function buildDust(){
    var html = '';
    for(var i=0;i<26;i++){
      var x = (Math.random()*100).toFixed(2), y = (Math.random()*100).toFixed(2);
      var d = (6+Math.random()*8).toFixed(2), dl = (-Math.random()*10).toFixed(2);
      var s = (0.5+Math.random()*0.9).toFixed(2);
      html += '<i style="left:'+x+'%;top:'+y+'%;animation-duration:'+d+'s;animation-delay:'+dl+'s;transform:scale('+s+')"></i>';
    }
    dustEl.innerHTML = html;

    var fg = '';
    for(var j=0;j<7;j++){
      var sz = (5+Math.random()*9).toFixed(1);
      fg += '<i style="left:'+(Math.random()*100).toFixed(1)+'%;top:'+(Math.random()*100).toFixed(1)+
            '%;width:'+sz+'px;height:'+sz+'px;opacity:'+(0.09+Math.random()*0.13).toFixed(2)+
            ';animation-delay:'+(-Math.random()*16).toFixed(1)+'s"></i>';
    }
    $('fgdust').innerHTML = fg;
  }
  var HEX = '0123456789ABCDEF';
  function hexCol(rows){
    var out = [];
    for(var r=0;r<rows;r++){
      var line = '';
      for(var c=0;c<3;c++){
        line += HEX[Math.floor(Math.random()*16)] + HEX[Math.floor(Math.random()*16)];
        if(c<2) line += ' ';
      }
      out.push(line);
    }
    return out.join('\n');
  }
  function buildData(){
    dcolL.textContent = hexCol(18);
    dcolR.textContent = hexCol(18);
  }
  var hexTimer = null;
  function startHex(){
    if(hexTimer) return;
    hexTimer = setInterval(function(){
      if(!playing) return;
      var fn = function(){ return Math.random() > 0.55; };
      dcolL.textContent = fn() ? hexCol(18) : dcolL.textContent;
      dcolR.textContent = fn() ? hexCol(18) : dcolR.textContent;
    }, 110);
  }

  /* 裂纹辉光层 + 碎片 */
  function buildFx(){
    cracks.forEach(function(c){
      var L = c.getTotalLength();
      c.__len = L;
      c.style.strokeDasharray = L;
      c.style.strokeDashoffset = L;
      var h = c.cloneNode(false);
      h.removeAttribute('id');
      var hcls = 'crackHalo';
      if(c.classList.contains('cold')) hcls += ' cold';
      if(c.classList.contains('keep')) hcls += ' keep';
      h.setAttribute('class', hcls);
      h.style.strokeDasharray = L;
      h.style.strokeDashoffset = L;
      h.__len = L;
      haloG.appendChild(h);
      halos.push(h);
    });
    /* 裂纹流光副本：一个亮点沿裂口向外跑 */
    cracks.forEach(function(c){
      var L = c.__len;
      var cf = c.cloneNode(false);
      cf.removeAttribute('id');
      var fcls = 'crackFlow';
      if(c.classList.contains('cold')) fcls += ' cold';
      cf.setAttribute('class', fcls);
      cf.style.strokeDasharray = (L*0.34).toFixed(1) + ' ' + (L*0.66).toFixed(1);
      cf.__len = L;
      crackFlowG.appendChild(cf);
      crackFlows.push(cf);

      var cg = c.cloneNode(false);
      cg.removeAttribute('id');
      cg.setAttribute('class', fcls.replace('crackFlow','crackGlow'));
      cg.style.strokeDasharray = (L*0.34).toFixed(1) + ' ' + (L*0.66).toFixed(1);
      cg.__len = L;
      crackFlowG.appendChild(cg);
      crackGlows.push(cg);
    });
    veins.forEach(function(v){
      v.__len = v.getTotalLength();
      var vf = v.cloneNode(false);
      vf.removeAttribute('id');
      vf.setAttribute('class','veinFlow');
      vf.style.strokeDasharray = (v.__len*0.30).toFixed(1) + ' ' + (v.__len*0.70).toFixed(1);
      vf.__len = v.__len;
      veinFlowG.appendChild(vf);
      veinFlows.push(vf);

      var vg2 = v.cloneNode(false);
      vg2.removeAttribute('id');
      vg2.setAttribute('class','veinGlow');
      vg2.style.strokeDasharray = (v.__len*0.30).toFixed(1) + ' ' + (v.__len*0.70).toFixed(1);
      vg2.__len = v.__len;
      veinFlowG.appendChild(vg2);
      veinGlows.push(vg2);
    });
    /* 装甲碎片：原点 + 飞出方向 */
    var DATA = [
      { pts:'872,366 914,352 930,378 906,398 876,392', vx:-62, vy:-236, rot:-42 },
      { pts:'1094,494 1138,482 1150,512 1112,526', vx:150, vy:-172, rot:34 },
      { pts:'470,452 516,444 526,472 484,482', vx:-206, vy:-96, rot:-58 },
      { pts:'1220,394 1260,382 1270,412 1230,424', vx:218, vy:-198, rot:48 },
      { pts:'1052,924 1102,914 1114,942 1064,954', vx:-78, vy:222, rot:30 },
      { pts:'714,520 758,508 770,536 724,550', vx:-26, vy:-226, rot:-26 }
    ];
    DATA.forEach(function(d){
      var hole = document.createElementNS('http://www.w3.org/2000/svg','polygon');
      hole.setAttribute('points', d.pts);
      hole.setAttribute('class','hole');
      $('holeG').appendChild(hole);

      var sh = document.createElementNS('http://www.w3.org/2000/svg','polygon');
      sh.setAttribute('points', d.pts);
      sh.setAttribute('class','shard');
      $('shardG').appendChild(sh);

      var hot = document.createElementNS('http://www.w3.org/2000/svg','polygon');
      hot.setAttribute('points', d.pts);
      hot.setAttribute('class','shardHot');
      hot.setAttribute('filter','url(#fGlowSoft)');
      $('shardG').appendChild(hot);

      shards.push({hole:hole, sh:sh, hot:hot, d:d});
    });

    /* 速度线（爆发瞬间向外飞散） */
    for(var i=0;i<13;i++){
      var a = (i/13)*Math.PI*2 + 0.21;
      var r1 = 300 + 90*Math.random(), r2 = r1 + 60 + 90*Math.random();
      var ln = document.createElementNS('http://www.w3.org/2000/svg','line');
      ln.setAttribute('x1', (810+Math.cos(a)*r1).toFixed(0));
      ln.setAttribute('y1', (740+Math.sin(a)*r1*0.86).toFixed(0));
      ln.setAttribute('x2', (810+Math.cos(a)*r2).toFixed(0));
      ln.setAttribute('y2', (740+Math.sin(a)*r2*0.86).toFixed(0));
      ln.setAttribute('class','speed');
      speedG.appendChild(ln);
    }
  }

  /* ================= 爆发视觉资产 ================= */
  var NS = 'http://www.w3.org/2000/svg';
  var rays = [], debris = [], embers = [];

  /* 径向光芒：整组缩放，避免逐条改属性 */
  function buildRays(){
    var g = rayG.getAttribute('transform');
    rays.length = 0;
    for(var i=0;i<28;i++){
      var a = (i/28)*Math.PI*2 + (Math.random()-0.5)*0.18;
      var len = 190 + Math.random()*300;
      var ln = document.createElementNS(NS,'line');
      ln.setAttribute('x1', (810+Math.cos(a)*70).toFixed(0));
      ln.setAttribute('y1', (740+Math.sin(a)*70).toFixed(0));
      ln.setAttribute('x2', (810+Math.cos(a)*len).toFixed(0));
      ln.setAttribute('y2', (740+Math.sin(a)*len*0.9).toFixed(0));
      ln.setAttribute('stroke', i%3===0 ? '#FFF2DC' : '#FFC078');
      ln.setAttribute('stroke-width', (3.0 + Math.random()*6.4).toFixed(1));
      ln.setAttribute('stroke-linecap','round');
      ln.setAttribute('opacity', (0.28 + Math.random()*0.45).toFixed(2));
      rayG.appendChild(ln);
      rays.push(ln);
    }
  }

  /* 残骸：破甲后长期漂浮的装甲碎片 */
  function buildDebris(){
    debrisG.innerHTML = '';
    debris.length = 0;
    for(var i=0;i<11;i++){
      var a = Math.random()*Math.PI*2;
      var r0 = 200 + Math.random()*270;
      var sz = 7 + Math.random()*15;
      var vn = 3 + Math.floor(Math.random()*3);
      var pts = [];
      for(var k=0;k<vn;k++){
        var ang = (k/vn)*Math.PI*2 + Math.random()*0.5;
        var rr = sz*(0.55 + Math.random()*0.65);
        pts.push((Math.cos(ang)*rr).toFixed(1)+','+(Math.sin(ang)*rr).toFixed(1));
      }
      var p = document.createElementNS(NS,'polygon');
      p.setAttribute('points', pts.join(' '));
      p.setAttribute('fill','#182233');
      p.setAttribute('stroke','rgba(255,146,74,.72)');
      p.setAttribute('stroke-width','1.3');
      p.setAttribute('opacity','0');
      debrisG.appendChild(p);
      debris.push({
        el:p,
        x: 810 + Math.cos(a)*r0,
        y: 740 + Math.sin(a)*r0*0.82,
        vx: (Math.random()-0.5)*150,
        vy: -34 - Math.random()*72,
        rot: Math.random()*360,
        vr: (Math.random()-0.5)*22,
        t0: 4.15 + i*0.10
      });
    }
  }

  /* 余烬：两次爆发各喷一批，带重力与闪烁 */
  function buildEmbers(){
    emberG.innerHTML = '';
    embers.length = 0;
    for(var i=0;i<72;i++){
      var c = document.createElementNS(NS,'circle');
      c.setAttribute('cx','0');
      c.setAttribute('cy','0');
      c.setAttribute('r', (1.6 + Math.random()*3.6).toFixed(1));
      c.setAttribute('fill', i%4===0 ? '#FFF0D0' : '#FFAE5E');
      c.setAttribute('opacity','0');
      emberG.appendChild(c);
      embers.push({
        el:c,
        burst: i < 40 ? 4.02 : 9.94,
        a: Math.random()*Math.PI*2,
        sp: 0.55 + Math.random()*1.45,
        r0: 30 + Math.random()*160,
        life: 1.0 + Math.random()*1.7,
        delay: Math.random()*0.32,
        size: 1.6 + Math.random()*3.8,
        seed: Math.random()*6.28
      });
    }
  }

  /* 远景星点 */
  function buildStars(){
    var html = '';
    for(var i=0;i<46;i++){
      html += '<i style="left:'+(Math.random()*100).toFixed(2)+'%;top:'+
              (Math.random()*100).toFixed(2)+'%;animation-delay:'+
              (-Math.random()*5.5).toFixed(2)+'s;transform:scale('+
              (0.6+Math.random()*0.8).toFixed(2)+')"></i>';
    }
    starsEl.innerHTML = html;
  }

  /* ================= 粒子 ================= */
  var bursts = [], inward = [];
  function buildParticles(){
    particlesEl.innerHTML = '';
    bursts = []; inward = [];
    var i;
    for(i=0;i<96;i++){
      var el = document.createElement('div');
      var isSpark = i%5===0;
      var isCool  = i%7===0;
      el.className = 'pt' + (isSpark?' spark':'') + (isCool?' cool':'') + (i%3===0?' sm':'');
      particlesEl.appendChild(el);
      var a = Math.random()*Math.PI*2;
      bursts.push({
        el:el, a:a,
        dist: 90 + Math.random()*(isSpark ? 520 : 400),
        delay: Math.random()*0.42,
        sp: 0.65 + Math.random()*0.8,
        spark: isSpark,
        t0: i < 46 ? 4.02 : 9.94
      });
    }
    for(i=0;i<26;i++){
      var e2 = document.createElement('div');
      e2.className = 'pt cool' + (i%2?' sm':'');
      particlesEl.appendChild(e2);
      inward.push({el:e2, a:Math.random()*Math.PI*2, dist:170+Math.random()*280, delay:Math.random()*0.5});
    }
  }

  /* ================= 字幕 / 遥测 ================= */
  var CAPS = [
    { t:0.00, k:'PHASE 00 · STANDBY',      m:'深层休眠',  s:'CORE DORMANT / 核心未检测到活动' },
    { t:1.50, k:'PHASE 01 · INTRUSION',    m:'检测到注入', s:'UNAUTHORIZED PAYLOAD / 权限校验失败' },
    { t:3.50, k:'PHASE 02 · ARMOR BREACH', m:'外骨骼破裂', s:'INTEGRITY 12% / 装甲结构失效' },
    { t:6.50, k:'PHASE 03 · ASSIMILATION', m:'宿主侵蚀',  s:'NEURAL LINK HIJACKED / 神经链路接管' },
    { t:9.50, k:'PHASE 04 · OVERDRIVE',    m:'限制器解除', s:'ALL LIMITERS OFFLINE / 全部限制已解除' }
  ];
  var curCap = -1;
  function setCap(i){
    if(i===curCap) return;
    curCap = i;
    var c = CAPS[i];
    capKick.textContent = c.k;
    capMain.textContent = c.m;
    capSub.textContent = c.s;
    cap.classList.remove('anim');
    void cap.offsetWidth;
    cap.classList.add('anim');
    cap.style.opacity = 1;
  }
  function setStatus(txt, cls){
    if(vStatus.textContent === txt) return;
    vStatus.textContent = txt;
    vStatus.className = 'v ' + (cls||'');
  }

  /* ================= 时间线 ================= */
  var fired = {};
  var envOn = {};
  function fireOnce(k, fn){ if(!fired[k]){ fired[k]=true; fn(); } }

  function update(t){
    /* at = 全局时钟；正片结束后 ambT 继续前进，所有"活体"动效都改用 at */
    var at = ambT > t ? ambT : t;

    /* ---- 全局相位 ---- */
    /* 三段色相（V2 配色）：深海蓝 → 深紫(侵蚀) → 橙(过载) */
    var vio = seg(t,5.6,7.4);
    var ovr = seg(t,9.2,11.0);
    skyV.style.opacity = (vio*0.95).toFixed(3);
    skyO.style.opacity = (ovr*0.9).toFixed(3);
    halo.style.background = 'radial-gradient(circle,' +
      'rgba(' + Math.round(58+170*vio+25*ovr) + ',' + Math.round(105-40*vio-20*ovr) + ',' +
      Math.round(160-100*vio-90*ovr) + ',' + (0.28+0.04*ovr).toFixed(2) + ') 0%,transparent 60%)';
    halo.style.opacity = (1 - 0.62*seg(t,11.5,13.2)).toFixed(2);
    /* 过载之后整体偏一点点红，只有十几个百分点，不要抢戏 */
    grade.style.opacity = (0.38*ovr).toFixed(3);

    stage.classList.toggle('alert', t>=1.5 && t<5.6);
    stage.classList.toggle('hot', t>=5.6);
    stage.classList.toggle('dark', t>=6.9);
    stage.classList.toggle('awake', t>=11.0);

    /* ---- 环境相位（只切一次，靠 CSS 过渡淡入） ---- */
    if(!envOn.stars && t>=0.9){ envOn.stars = 1; starsEl.style.opacity = 0.9; }
    if(!envOn.ray && t>=2.0){ envOn.ray = 1; rayA.style.opacity = 0.62; rayB.style.opacity = 0.50; }
    if(!envOn.radar && t>=3.55){ envOn.radar = 1; radarEl.style.opacity = 0.46; }
    if(!envOn.ray2 && t>=7.0){ envOn.ray2 = 1; rayC.style.opacity = 0.14; }
    if(!envOn.radar2 && t>=9.95){ envOn.radar2 = 1; radarEl.style.opacity = 0.86; }
    /* 底噪随剧情升温 */
    if(!envOn.d1 && t>=1.5 && actx){ envOn.d1 = 1; setDrone(1.06, 0.85); }
    if(!envOn.d2 && t>=6.9 && actx){ envOn.d2 = 1; setDrone(1.16, 1.22); }
    if(!envOn.d3 && t>=9.95 && actx){ envOn.d3 = 1; setDrone(1.34, 1.62); }

    /* ---- 幕0 待机：整只鲸鱼以低透明度呼吸（剪影） ---- */
    var breath = 0.5 + 0.5*Math.sin(t*2.2);
    var sinkO = 0.30 + 0.07*breath;
    var openP = easeOut(seg(t,1.45,2.35));
    whaleG.style.opacity = (sinkO + (1-sinkO)*openP).toFixed(3);
    pBody.style.opacity = 1;
    pBelly.style.opacity = (t<1.6 ? 0.72 : (0.72 + 0.28*seg(t,1.6,3.0))).toFixed(2);

    /* ---- 幕1 入侵：扫描 + 轮廓点亮 + 睁眼 ---- */
    var sp = seg(t,1.5,3.3);
    if(sp>0.001 && sp<1){
      scan.style.opacity = '1';
      scan.style.top = (4 + sp*92).toFixed(2) + '%';
    } else {
      scan.style.opacity = '0';
    }
    if(t>=3.3 && t<3.9){
      scan.classList.add('warm');
      scan.style.opacity = (0.9*(1-seg(t,3.3,3.9))).toFixed(2);
      scan.style.top = (4 + seg(t,3.3,3.9)*96).toFixed(2) + '%';
    }
    /* 轮廓描光：常驻淡廓 + 扫描渐亮 */
    var trP = easeOut(seg(t,1.65,3.25));
    traceBody.style.opacity = (0.26 + 0.44*trP - 0.09*seg(t,10.2,11.6)).toFixed(2);
    traceBody.style.strokeDashoffset = (-(t*115)).toFixed(0);
    /* 睁眼 */
    var eyeOpen = easeOut(seg(t,2.6,3.4));
    var eyeSX = eyeOpen>0 ? 1 : 0;
    /* 定版眨眼：两次短促闭合（闭合–睁开各约 0.26s） */
    var bl1 = Math.max(0, 1 - Math.abs(t - 13.06)/0.132);
    var bl2 = Math.max(0, 1 - Math.abs(t - 14.24)/0.150);
    var blink = Math.max(bl1, bl2);
    /* 定版循环：每 3.2 秒一次慢眨眼（0.95 秒闭合→睁开），永不停止 */
    var amb = at - TOTAL;
    if(amb > 0.55){
      var bph = (amb - 0.55) % 3.6, slow = 0;
      if(bph < 0.90){
        var bq = bph/0.90;
        slow = bq < 0.46 ? Math.sin(Math.PI*0.5*Math.min(1, bq/0.46))
                         : Math.cos(Math.PI*0.5*Math.min(1, (bq-0.46)/0.54));
      }
      blink = Math.max(blink, 0.985*slow);
      /* 呼吸：眼皮极轻微的起伏，眼睛始终"活着" */
      blink = Math.max(blink, 0.05*(0.5 + 0.5*Math.sin(amb*1.15)));
      /* 眨眼那一瞬的轻声（很轻，只做"活物"提示） */
      fireOnce('ambBlink'+Math.floor((amb - 0.55)/3.6), function(){
        if(actx && !muted){
          whoosh(0.16, 2200, 620, 0.030, 0, busMech, 7);
          tone(176, 0.10, 'sine', 0.022, 120, 0.02, busMech);
        }
      });
    }
    blink = blink*blink*(3 - 2*blink);
    var eyeSY = (0.04 + 0.96*eyeOpen) * (1 - 0.94*blink);
    if(pEye){
      pEye.setAttribute('transform','translate(915 690) scale('+eyeSX.toFixed(3)+' '+eyeSY.toFixed(3)+') translate(-915 -690)');
    }
    /* 眼睑折痕 + 闭眼赤光：远景里也能看清"眨"这个动作 */
    if(eyeCrease){
      eyeCrease.style.opacity = (t >= 10.3 ? Math.max(0, (blink-0.42)/0.58)*0.95 : 0).toFixed(2);
    }
    if(eyeRim){
      eyeRim.style.opacity = (t >= 10.3 ? (0.08 + 0.50*blink) : 0).toFixed(2);
    }
    eyeGlow.style.opacity = (0.42*eyeOpen*(1-seg(t,9.6,10.2))).toFixed(2);
    if(t>=3.0 && t<3.6){
      var eg = 0.9 + 0.1*Math.sin(t*40);
      eyeGlow.style.opacity = (0.45*eg).toFixed(2);
    }

    /* ---- 幕2 破甲：裂纹 + 碎片 + 冲击 ---- */
    var t0 = 3.55;
    cracks.forEach(function(c,i){
      var delay = i<7 ? i*0.075 : 0.40 + (i-7)*0.055;
      var p = clamp01((t - t0 - delay)/0.55);
      var e = easeOut(p);
      c.style.opacity = p>0 ? 1 : 0;
      c.style.strokeDashoffset = (c.__len*(1-e)).toFixed(1);
      var h = halos[i];
      var hf = 0.85 * (1 - seg(t,11.6,12.6)) * (t>11.6 ? 1 : 0.72);
      h.style.opacity = p>0 ? Math.max(hf, 0.28).toFixed(2) : 0;
      h.style.strokeDashoffset = (h.__len*(1-e)).toFixed(1);
    });
    /* 幕5 裂纹残余脉动 */
    if(t>=11.6){
      var pl = 0.55 + 0.45*Math.sin(at*3.4);
      haloG.style.opacity = pl.toFixed(2);
      crackG.style.opacity = (0.55+0.45*pl).toFixed(2);
    } else {
      haloG.style.opacity = 1; crackG.style.opacity = 1;
    }

    shards.forEach(function(s,i){
      var st = 4.05 + i*0.13;
      var p = clamp01((t - st)/1.5);
      var e = easeOut(p);
      var d = s.d;
      var far = (t - st - 1.5);
      var drift = far>0 ? 1 + far*0.10 : 1;
      var tx = d.vx*e*drift, ty = d.vy*e*drift + 90*e*e;
      var tr = 'translate('+tx.toFixed(1)+' '+ty.toFixed(1)+') rotate('+(d.rot*e).toFixed(1)+' 900 740)';
      s.sh.setAttribute('transform', tr);
      s.hot.setAttribute('transform', tr);
      s.hot.setAttribute('transform', tr + ' scale(1.06)');
      var op = p>0 ? Math.max(0, 1 - seg(t, st+0.85, st+1.55)) : 0;
      s.sh.style.opacity = op.toFixed(2);
      s.hot.style.opacity = (op*0.34*(1 - seg(t, st+1.2, st+3.0))).toFixed(2);
      s.hole.style.opacity = (p>0 ? (0.88*(1 - seg(t, st+0.85, st+1.95))).toFixed(2) : 0);
    });

    /* 冲击波 */
    function shock(el, ts, rMax, w){
      var p = clamp01((t-ts)/0.85);
      if(p<=0 || p>=1){ el.style.opacity = 0; return; }
      el.setAttribute('r', (40 + rMax*easeOut(p)).toFixed(0));
      el.style.opacity = ((1-p)*0.9).toFixed(2);
      el.style.strokeWidth = (w*(1-p*0.7)).toFixed(2);
    }
    shock(shock1, 4.10, 500, 3.4);
    shock(shock2, 4.44, 700, 1.5);
    shock(shock3, 9.95, 560, 4.2);
    shock(shock4, 10.38, 820, 1.7);

    /* ---- 爆炸核心：火球 / 径向光芒 / 粉尘环 ---- */
    var fbMaxOp = 0, fbMaxOp2 = 0;
    function coreBurst(ts, sc){
      var p = seg(t, ts, ts + 0.44);
      if(p > 0 && p < 1){
        var eF = easeOut(p);
        fireball.setAttribute('r', (38 + 232*eF*sc).toFixed(0));
        fireball.style.opacity = Math.pow(1-p, 1.5).toFixed(2);
        fireball2.setAttribute('r', (38 + 380*eF*sc).toFixed(0));
        fireball2.style.opacity = (0.42*Math.pow(1-p, 2.1)).toFixed(2);
      } else {
        fireball.style.opacity = 0;
        fireball2.style.opacity = 0;
      }
      var rp = seg(t, ts - 0.03, ts + 0.52);
      if(rp > 0 && rp < 1){
        rayG.style.opacity = (0.95*Math.pow(1-rp, 1.45)).toFixed(2);
        var k = (0.30 + 1.55*easeOut(rp)).toFixed(3);
        rayG.setAttribute('transform','translate(810 740) scale('+k+') translate(-810 -740)');
      } else {
        rayG.style.opacity = 0;
      }
      var dp = seg(t, ts + 0.04, ts + 1.15);
      if(dp > 0 && dp < 1){
        var de = easeOut(dp);
        dustRing.setAttribute('rx', (70 + 580*de*sc).toFixed(0));
        dustRing.setAttribute('ry', (16 + 132*de*sc).toFixed(0));
        dustRing.style.opacity = (0.52*Math.pow(1-dp, 1.4)).toFixed(2);
        dustRing2.setAttribute('rx', (60 + 430*de*sc).toFixed(0));
        dustRing2.setAttribute('ry', (13 + 98*de*sc).toFixed(0));
        dustRing2.style.opacity = (0.38*Math.pow(1-dp, 1.15)).toFixed(2);
      } else {
        dustRing.style.opacity = 0;
        dustRing2.style.opacity = 0;
      }
    }
    coreBurst(4.05, 1.0);
    coreBurst(9.95, 1.30);

    /* ---- 镜头光晕 ---- */
    var fpA = seg(t, 4.03, 4.34), fpB = seg(t, 9.94, 10.46);
    var fOp = 0;
    if(fpA > 0 && fpA < 1) fOp = Math.max(fOp, 0.42*Math.pow(1-fpA, 1.5));
    if(fpB > 0 && fpB < 1) fOp = Math.max(fOp, 0.82*Math.pow(1-fpB, 1.7));
    flareEl.style.opacity = fOp.toFixed(2);

    /* ---- 幕3 侵蚀：黑色腐蚀吞掉白腹 + 竖瞳 + 眼角血丝 ---- */
    var cor = seg(t,6.55,8.7);
    if(cor>0){
      corrode.setAttribute('r', (70 + 1640*Math.pow(cor,1.75)).toFixed(0));
      corrode.style.opacity = Math.min(0.68, cor*4).toFixed(2);
    } else { corrode.style.opacity = 0; }
    /* 定版视线：每眨一两次就往左、再往右瞟一眼，眼睛就"活"了。
       周期 5.6s，和 3.6s 的眨眼错开，所以不会每次都踩在同一拍上 */
    var gaze = 0;
    if(amb > 0.55){
      var gp = (amb - 0.55) % 5.6;
      if(gp >= 1.90 && gp < 2.34)      gaze = -32*easeInOut(seg(gp, 1.90, 2.34));
      else if(gp >= 2.34 && gp < 3.58) gaze = -32;
      else if(gp >= 3.58 && gp < 4.02) gaze = -32 + 64*easeInOut(seg(gp, 3.58, 4.02));
      else if(gp >= 4.02 && gp < 5.12) gaze = 32;
      else if(gp >= 5.12 && gp < 5.60) gaze = 32*(1 - easeInOut(seg(gp, 5.12, 5.60)));
    }
    pPupil.style.opacity = eyeOpen > 0.06 ? 1 : 0;
    pPupil.setAttribute('transform','translate('+(905 + gaze).toFixed(1)+' 700) scale(1 '+eyeSY.toFixed(3)+') translate(-905 -700)');
    var evP = seg(t,6.6,8.0);
    var evStrong = seg(t,10.3,11.8);
    /* 侵蚀期：血丝搏动；觉醒后：常亮并加重 */
    var evOp = t >= 10.3
      ? (0.50 + 0.20*Math.sin(at*2.6)) * (0.85 + 0.15*evStrong)
      : (evP > 0 ? evP*(0.45 + 0.45*Math.sin(at*3.4)) : 0);
    eyeVeinG.style.opacity = Math.min(1, evOp).toFixed(2);
    eyeInnerG.style.opacity = (seg(t,8.6,10.4)*(0.55 + 0.45*Math.sin(at*4.8))).toFixed(2);

    /* 觉醒后眼周一层很淡的暖红余晖：只加色温，不做恶魔眼 */
    var redP = seg(t,10.5,12.3);
    if(redP > 0){
      var rp = easeOut(redP);
      /* 眨眼时红光同步衰减，否则闭合的眼缝上还挂着一团光 */
      var blDim = 1 - 0.70*blink;
      eyeRedHalo.style.opacity = (0.15*rp*(0.86 + 0.14*Math.sin(at*1.5))*blDim).toFixed(2);
    } else {
      eyeRedHalo.style.opacity = 0;
    }
    pupilCore.style.opacity = 0;
    pupilHot.style.opacity = 0;

    /* ---- 幕4 过载：能量环 + 爆发 + 白闪 ---- */
    var ringP = seg(t,9.0,9.9);
    if(t>=9.0 && t<10.0){
      ringG.style.opacity = (0.9*Math.sin(Math.PI*ringP)).toFixed(2);
      ringG.setAttribute('transform','translate(810 740) scale('+(2.4-1.5*ringP).toFixed(3)+') translate(-810 -740)');
    } else { ringG.style.opacity = 0; }

    var flashP = seg(t,9.94,10.08);
    flash.style.opacity = (flashP>0 && flashP<1 ? (0.72*Math.sin(Math.PI*flashP)).toFixed(2) : 0);

    /* 常驻数据环缓慢旋转 */
    ringBase.setAttribute('transform','rotate('+(at*3.4).toFixed(1)+' 810 740)');

    /* 速度线爆发 */
    var spd = seg(t,9.96,11.0);
    if(spd>0 && spd<1){
      speedG.style.opacity = (0.8*Math.pow(1-spd,1.7)).toFixed(2);
      speedG.setAttribute('transform','translate(810 740) scale('+(0.55+2.6*easeOut(spd)).toFixed(3)+') translate(-810 -740)');
    } else { speedG.style.opacity = 0; }

    var vue = seg(t,10.6,12.0);
    veinG.style.opacity = (vue*0.95*(0.6+0.4*Math.sin(at*5))).toFixed(2);
    veins.forEach(function(v,i){
      v.style.strokeDashoffset = (((at*300 + i*70) % 266)).toFixed(0);
    });

    /* ---- 能量流光：从眼睛沿裂纹 / 脉络向外淌 ---- */
    var flowP = seg(t,10.8,11.9);
    if(flowP > 0){
      var fk = easeOut(flowP);
      /* 呼吸：整体明暗 4.6 秒一轮，流速也一起起伏，像有东西在里面持续涌动 */
      /* 呼吸放慢到约 11 秒一轮；流速只轻微起伏，永远是缓缓向前淌 */
      var fbr = 0.80 + 0.20*Math.sin(at*0.56);
      var fspd = 1 + 0.16*Math.sin(at*0.40);
      crackFlowG.style.opacity = 1;
      crackFlows.forEach(function(cf,i){
        var ph = (at*138*fspd + i*160) % cf.__len;
        cf.style.strokeDashoffset = (-ph).toFixed(1);
        cf.style.opacity = (fk*fbr*0.68*(0.95 + 0.05*Math.sin(at*1.5 + i*0.9))).toFixed(2);
      });
      crackGlows.forEach(function(cg,i){
        var phg = (at*138*fspd + i*160) % cg.__len;
        cg.style.strokeDashoffset = (-phg).toFixed(1);
        cg.style.opacity = (fk*0.24*fbr*(0.92 + 0.08*Math.sin(at*1.5 + i*0.9))).toFixed(2);
      });
      veinFlowG.style.opacity = 1;
      veinFlows.forEach(function(vf,i){
        var ph2 = (at*104*fspd + i*120) % vf.__len;
        vf.style.strokeDashoffset = ph2.toFixed(1);
        vf.style.opacity = (fk*fbr*0.58*(0.95 + 0.05*Math.sin(at*1.8 + i*1.3))).toFixed(2);
      });
      veinGlows.forEach(function(vg3,i){
        var ph3 = (at*104*fspd + i*120) % vg3.__len;
        vg3.style.strokeDashoffset = ph3.toFixed(1);
        vg3.style.opacity = (fk*0.20*fbr*(0.92 + 0.08*Math.sin(at*1.8 + i*1.3))).toFixed(2);
      });
    } else {
      crackFlowG.style.opacity = 0;
      veinFlowG.style.opacity = 0;
    }

    /* 觉醒背光：从内部透出的轮廓光 */
    var rimP = seg(t, 10.9, 12.4);
    if(rimP > 0){
      rimG.style.opacity = (0.52*easeOut(rimP)*(0.62 + 0.38*Math.sin(at*2.6))).toFixed(2);
    } else { rimG.style.opacity = 0; }

    /* 眼睛终态强光：收敛到"轮廓光"级别，否则会盖掉眼球本身的形状 */
    if(t>=10.2){
      var eg2 = 0.55 + 0.45*Math.sin(at*3.0);
      var dim = 1 - 0.55*blink;
      eyeGlow.style.opacity = ((0.22 + 0.16*eg2)*dim).toFixed(2);
      beamGlow.style.opacity = ((0.24 + 0.18*eg2)*dim).toFixed(2);
    } else { beamGlow.style.opacity = 0; }

    /* ---- 定版氛围：缓慢上升的能量微粒，让最后一帧不是一张死图 ---- */
    var mAmb = seg(at, TOTAL - 0.15, TOTAL + 1.8);
    moteG.style.opacity = mAmb.toFixed(2);
    if(mAmb > 0.001){
      for(var mi=0;mi<motes.length;mi++){
        var mo = motes[mi];
        var life = (at*0.115 + mo.r) % 1;
        mo.el.setAttribute('cx', (mo.x + Math.sin(at*0.68 + mo.ph)*mo.amp).toFixed(1));
        mo.el.setAttribute('cy', (mo.y - life*mo.rise).toFixed(1));
        mo.el.setAttribute('opacity', (mAmb*0.78*Math.sin(Math.PI*life)).toFixed(2));
      }
    }
    /* 整体极轻的呼吸缩放（约 0.45%），配合眼睛让画面"活着" */
    var brS = 1 + 0.0045*Math.sin(at*1.12)*mAmb;

    /* 震动 */
    var shake = 0;
    if(t>=4.05 && t<4.65) shake = 7*(1-seg(t,4.05,4.65));
    if(t>=9.95 && t<10.7) shake = 9*(1-seg(t,9.95,10.7));
    if(t>=5.6 && t<6.4) shake += 1.4;
    var punch = 1 + 0.035*Math.sin(Math.PI*seg(t,4.05,4.62)) + 0.05*Math.sin(Math.PI*seg(t,9.95,10.68));
    /* 定版推镜：鲸鱼缓慢逼近，眼睛随之放大 */
    var dollyAmp = ODROOT.clientWidth < 620 ? 0.028 : 0.085;
    var dolly = 1 + dollyAmp*easeInOut(seg(t,12.15,14.85));
    if(shake>0.2){
      var sx = (Math.random()-0.5)*shake, sy = (Math.random()-0.5)*shake;
      core.style.transform = 'translate(calc(-50% + '+sx.toFixed(2)+'px),calc(-50% + '+sy.toFixed(2)+'px)) scale('+(punch*dolly*brS).toFixed(4)+')';
      grid.style.transform = 'translate('+(sx*0.4).toFixed(2)+'px,'+(sy*0.4).toFixed(2)+'px)';
    } else {
      core.style.transform = 'translate(-50%,-50%) scale('+(punch*dolly*brS).toFixed(4)+')';
      grid.style.transform = 'translate(0,0)';
    }

    /* ---- 残骸漂浮 ---- */
    debris.forEach(function(d){
      var p = t - d.t0;
      if(p <= 0){ d.el.setAttribute('opacity','0'); return; }
      var eD = easeOut(clamp01(p/1.15));
      var drag = Math.max(0, p - 1.15);
      var x = d.x + d.vx*eD + d.vx*0.42*drag;
      var y = d.y + d.vy*eD + 7.5*drag;
      var rot = d.rot + d.vr*eD + d.vr*0.14*drag;
      d.el.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+rot.toFixed(1)+')');
      var dop = Math.min(1, p*2.4) * (1 - 0.55*seg(t, 12.4, 14.4));
      d.el.setAttribute('opacity', (dop*0.70).toFixed(2));
    });

    /* ---- 余烬 ---- */
    embers.forEach(function(em){
      var p = t - em.burst - em.delay;
      if(p <= 0 || p > em.life){
        if(em.__on){ em.el.setAttribute('opacity','0'); em.__on = 0; }
        return;
      }
      em.__on = 1;
      var q = p/em.life;
      var dist = (em.r0 + em.sp*300*q) * q * 1.55;
      var x = 810 + Math.cos(em.a)*dist;
      var y = 740 + Math.sin(em.a)*dist*0.82 + 300*q*q;
      em.el.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+')');
      var fl = 0.5 + 0.5*Math.sin(p*24 + em.seed);
      em.el.setAttribute('opacity', (Math.pow(1-q,1.4)*fl).toFixed(2));
    });

    /* ---- 粒子 ---- */
    var cx = 50, cy = 44.5;
    inward.forEach(function(p,i){
      var q = seg(t, 6.6 + p.delay, 9.3 + p.delay);
      if(q<=0 || q>=1){ p.el.style.opacity = 0; return; }
      var rr = p.dist*(1-easeIn(q));
      p.el.style.opacity = (0.75*Math.sin(Math.PI*q)).toFixed(2);
      p.el.style.transform = 'translate(-50%,-50%) translate('+(Math.cos(p.a)*rr).toFixed(1)+'px,'+(Math.sin(p.a)*rr*0.72).toFixed(1)+'px)';
    });
    bursts.forEach(function(p){
      var q = clamp01((t - p.t0 - p.delay)/(1.5*p.sp));
      if(q<=0 || q>=1){ p.el.style.opacity = 0; return; }
      var rr = p.dist*easeOut(q);
      var op = 0.9*(1-q)*Math.min(1,q*8);
      p.el.style.opacity = op.toFixed(2);
      var deg = p.spark ? (p.a*180/Math.PI).toFixed(0) : 0;
      p.el.style.transform = 'translate(-50%,-50%) translate('+
        (Math.cos(p.a)*rr).toFixed(1)+'px,'+(Math.sin(p.a)*rr*0.78).toFixed(1)+'px) rotate('+deg+'deg)';
    });

    /* ---- 字幕 / 遥测 / 时间码 ---- */
    var ci = 0;
    for(var k=0;k<CAPS.length;k++){ if(t >= CAPS[k].t) ci = k; }
    setCap(ci);
    if(t>=12.2){ cap.style.opacity = 0; }
    if(skipBtn && skipBtn.classList.contains('gone')) skipBtn.classList.remove('gone');

    /* ---- 英文旁白：逐句贴合画面相位（念的就是左侧那几句英文） ---- */
    for(var vv=0;vv<VO_LINES.length;vv++){
      if(t >= VO_LINES[vv].t){
        (function(idx){
          fireOnce('vo'+idx, function(){
            if(cueSilent){ showVO(idx); return; }   /* 定格出图模式：只出字幕，不出声 */
            /* 通播提示音：很轻的一声 FM，像通讯链路打开 */
            if(actx && !muted) fm(1180, 2.0, 1.2, 0.16, 0.035, 0, busUi, 900);
            voQ.push(idx);      /* 入队：等上一句真正念完再开口 */
            voPump();
          });
        })(vv);
      }
    }
    /* 只有这一刻没在念，才把上一句的字幕收掉；正在念就让它念完再走 */
    if(voLine && !voSpeaking && t >= 9.50 && t < VO_LINES[4].t) voLine.classList.remove('on');
    if(voLine && at >= 15.8) voLine.classList.remove('on');

    capKick.style.color = t>=9.5 ? '#FFB066' : '#FD5E26';

    // 遥测
    var p1 = seg(t,1.5,2.4);
    for(var r=0;r<teleRows.length;r++){
      var rp = seg(t, 0.35 + r*0.14, 0.9 + r*0.14);
      teleRows[r].classList.toggle('on', rp>0);
    }
    setStatus(t<1.5?'DORMANT':(t<3.6?'DETECTING':(t<6.9?'BREACHED':(t<9.9?'ASSIMILATING':'OVERRIDE'))),
      t<1.5?'':(t<3.6?'warn':(t<6.9?'crit':'ok')));
    var integ = t<3.6 ? 100 : (t<9.9 ? 100 - 88*easeOut(seg(t,3.6,6.4)) : 12 + 135*easeIn(seg(t,9.9,11.6)));
    vInteg.textContent = integ.toFixed(0) + '%';
    vInteg.className = 'v ' + (integ<50?'crit':(integ>110?'ok':''));
    var neural = t<6.5 ? 0 : (t<9.9 ? 48*easeIn(seg(t,6.5,9.5)) : 48 + 51.7*easeOut(seg(t,9.5,11.4)));
    vNeural.textContent = neural.toFixed(1) + '%';
    vNeural.className = 'v ' + (neural>90?'ok':'');
    vThreat.textContent = t<1.5?'LOW':(t<3.6?'ELEVATED':(t<6.9?'CRITICAL':(t<9.9?'OMEGA':'OMEGA')));
    vThreat.className = 'v ' + (t<1.5?'':(t<3.6?'warn':'crit'));
    var temp = 34 + (t<3.6 ? 20*seg(t,1.5,3.6) : (t<9.9 ? 180*seg(t,3.6,6.9) : 8900*easeIn(seg(t,9.9,11.8))));
    vTemp.textContent = (temp<1000 ? temp.toFixed(0)+'°C' : Math.round(temp).toLocaleString()+'°C');
    vTemp.className = 'v ' + (temp>500?'crit':'');

    var fr = Math.floor(t*24);
    tcode.textContent = pad2(0) + ':' + pad2(Math.floor(t)) + ':' + pad2(fr%24) + ':' + pad2(Math.floor(fr/24)%24);
    progBar.style.width = (t/TOTAL*100).toFixed(2) + '%';

    /* ---- 标题定版 ---- */
    var tp = seg(t,12.1,13.1);
    if(tp>0){
      title.style.opacity = easeOut(tp).toFixed(2);
      title.style.transform = 'translateX(-50%) translateY('+(10*(1-easeOut(tp))).toFixed(1)+'px)';
      titleLine.style.width = (easeOut(seg(t,12.5,13.4))*250).toFixed(0)+'px';
    }

    /* ---- 光束 ---- */
    if(t>=10.2){
      var bp = seg(t,10.2,11.2);
      beamGlow.setAttribute('transform','translate(915 690) scale('+(0.6+0.4*bp).toFixed(3)+') translate(-915 -690)');
    }

    /* ---- 音效事件（换回第一版的环境音设计：干净、克制、只做气氛） ---- */
    if(!cueSilent && t>=1.5) fireOnce('a1', function(){
      tone(1320, 0.07, 'square', 0.10, null, 0,    busUi);
      tone(1320, 0.07, 'square', 0.10, null, 0.16, busUi);
      noise(0.5, 0.05, 'highpass', 5200);
    });
    if(!cueSilent && t>=2.5) fireOnce('a2', function(){
      tone(260, 0.5, 'sine', 0.12, 520);
    });
    if(!cueSilent && t>=3.5) fireOnce('a3', function(){
      noise(0.55, 0.12, 'highpass', 1800);
      tone(70, 0.42, 'sine', 0.17, 38);
      for(var i=0;i<5;i++) noise(0.18, 0.07, 'bandpass', 2600+i*700, 3, i*0.07);
    });
    /* 第一爆：整块外骨骼像玻璃一样崩开 */
    if(!cueSilent && t>=4.05) fireOnce('a4', function(){ glassBreak(1.0, 0); });
    if(!cueSilent && t>=4.08) fireOnce('g1', function(){ bars.style.opacity = 0.42; setTimeout(function(){ bars.style.opacity = 0; }, 170); });
    /* 碎玻璃落地：几粒清亮余响，只是收尾 */
    if(!cueSilent && t>=4.62) fireOnce('a4b', function(){
      for(var i=0;i<7;i++){
        var dl = i*0.10 + Math.random()*0.08;
        noise(0.05, 0.060, 'bandpass', 3200 + Math.random()*4200, 14, dl, busSfx);
        tone(2400 + Math.random()*2600, 0.18, 'sine', 0.034, 1750, dl, busUi);
      }
    });
    /* 能量注入：5.60 起一节比一节强，一路顶到 9.95 的爆点。
       原来这里的 a5(riser 80→200) 已删除 —— 它和能量段第 1~2 节同为低频上升，
       两段叠在一起会糊，上升只留能量段这一条。 */
    if(!cueSilent && t>=5.6) fireOnce('a5e', function(){ energyCharge(0); });
    if(!cueSilent && t>=6.7) fireOnce('a6', function(){
      tone(44, 2.4, 'sine', 0.22, 34);
      noise(1.6, 0.06, 'lowpass', 420);
    });
    if(!cueSilent && t>=7.0) fireOnce('a7', function(){ tone(880, 0.30, 'sine', 0.10, 220); });
    /* 原来的 a8(riser 120→1800) 已删除：它横跨 9.2~10.5，
       和能量段第 4 节的上升完全重复，且会盖住爆点。 */

    /* 第二爆前的工业警告三连：9.44 / 9.61 / 9.78，间距 0.17 秒
       —— 与 C 素材 5.50 / 5.67 / 5.83 的间距完全一致，一个数都没改。
       第四下就是 9.95 的爆炸本身，正好复刻 C 里"嘟嘟嘟 → 砰"的节奏 */
    if(PIP_ON && !cueSilent && t>=9.44) fireOnce('a9p1', function(){ warnPip(0, 0.16); });
    if(PIP_ON && !cueSilent && t>=9.61) fireOnce('a9p2', function(){ warnPip(0, 0.21); });
    if(PIP_ON && !cueSilent && t>=9.78) fireOnce('a9p3', function(){ warnPip(0, 0.26); });

    /* 第二爆：恢复 V7 的 impactBurst（东哥指认的那声"很大的咚"），
       音头上再叠一声"嘟"，两者同时起音 —— 这既是卡点，也把"嘟"补回来了。
       ?boom=pure  只放 impactBurst，不加"嘟"
       ?boom=warn  回退 V10 自制的警告咚 */
    if(!cueSilent && t>=9.95) fireOnce('a9', function(){
      if(BOOM_MODE === 'warn'){ warnBurst(1.0, 0, false); return; }
      if(SAMPLE_ON){
        /* 素材已经在 scheduleBoom() 里按音频时钟排好了，这里只做兜底：
           万一解码没赶上（首帧就点播放的极端情况），用原爆炸顶上，不许空掉 */
        if(!boomBuf) impactBurst(1.0, 0);
        if(BOOM_MODE === 'mix') impactBurst(0.62, 0);
        return;
      }
      impactBurst(1.0, 0);
      if(BOOM_MODE !== 'pure') duAt(0, 0.44);
    });
    if(!cueSilent && t>=9.98) fireOnce('g2', function(){ bars.style.opacity = 0.55; setTimeout(function(){ bars.style.opacity = 0; }, 210); });
    if(!cueSilent && t>=10.4) fireOnce('a10', function(){ tone(330, 1.2, 'triangle', 0.10, 660); });
    if(!cueSilent && t>=12.1) fireOnce('a11', function(){
      tone(1560, 0.06, 'square', 0.10, null, 0, busUi);
      tone(780, 0.9, 'sine', 0.10, 390);
    });
  }

  /* ================= 播放控制 ================= */
  var playing = false, rafId = null, t0 = 0, done = false, started = false;

  function loop(now){
    if(!playing) return;
    var el = (now - t0)/1000 * OD_SPEED;
    var t = el >= TOTAL ? TOTAL : el;
    ambT = el;
    update(t);
    if(el >= TOTAL && !done){ done = true; enterAmbient(); }
    /* 定版之后不再停机：眼睛呼吸式眨动、脉络流光继续淌，雷达继续转 */
    rafId = requestAnimationFrame(loop);
  }
  /* 正片结束：底噪收到很轻的一层，给"活着"的定版留空间 */
  function enterAmbient(){
    if(actx && !muted) setDrone(1.2, 0.5);
    cap.style.opacity = 0;
  }
  function reset(){
    fired = {}; done = false; curCap = -1;
    skyV.style.opacity = 0; skyO.style.opacity = 0;
    stage.className = 'stage';
    envOn = {};
    starsEl.style.opacity = 0; radarEl.style.opacity = 0; flareEl.style.opacity = 0;
    rayA.style.opacity = 0; rayB.style.opacity = 0; rayC.style.opacity = 0;
    fireball.style.opacity = 0; fireball2.style.opacity = 0; rayG.style.opacity = 0;
    dustRing.style.opacity = 0; dustRing2.style.opacity = 0;
    debris.forEach(function(d){ d.el.setAttribute('opacity','0'); });
    embers.forEach(function(em){ em.el.setAttribute('opacity','0'); em.__on = 0; });
    flash.style.opacity = 0;
    bars.style.opacity = 0;
    scan.classList.remove('warm');
    scan.style.opacity = 0;
    title.style.opacity = 0; titleLine.style.width = '0px';
    if(skipBtn) skipBtn.classList.remove('gone', 'hit');
    cap.style.opacity = 1;
    cap.classList.remove('anim');
    pPupil.style.opacity = 0;
    pEye.setAttribute('transform','translate(915 690) scale(1 0.04) translate(-915 -690)');
    whaleG.style.opacity = 0.3;
    eyeVeinG.style.opacity = 0;
    speedG.style.opacity = 0;
    eyeGlow.style.opacity = 0; beamGlow.style.opacity = 0;
    corrode.style.opacity = 0; corrode.setAttribute('r', 0);
    ringG.style.opacity = 0; veinG.style.opacity = 0; rimG.style.opacity = 0;
    crackFlowG.style.opacity = 0; veinFlowG.style.opacity = 0;
    eyeRedHalo.style.opacity = 0; pupilCore.style.opacity = 0; pupilHot.style.opacity = 0;
    eyeInnerG.style.opacity = 0;
    [shock1,shock2,shock3,shock4].forEach(function(s){ s.style.opacity = 0; });
    cracks.forEach(function(c,i){
      c.style.opacity = 0;
      c.style.strokeDashoffset = c.__len;
      halos[i].style.opacity = 0;
      halos[i].style.strokeDashoffset = halos[i].__len;
    });
    shards.forEach(function(s){
      s.sh.style.opacity = 0; s.hot.style.opacity = 0; s.hole.style.opacity = 0;
      s.sh.removeAttribute('transform'); s.hot.removeAttribute('transform');
    });
    bursts.concat(inward).forEach(function(p){ p.el.style.opacity = 0; });
    core.style.transform = 'translate(-50%,-50%)';
    grid.style.transform = 'translate(0,0)';
    dcolL.style.opacity = 0; dcolR.style.opacity = 0;
    progBar.style.width = '0%';
    ambT = 0; done = false;
    voQ = []; voBusy = false;
    if(voRel){ clearTimeout(voRel); voRel = null; }
    if(actx) duckBuses(false);
    if(synth){ try{ synth.cancel(); }catch(e){} }
    if(voLine) voLine.classList.remove('on');
    if(voTxt) voTxt.textContent = '';
    voIdx = -1;
    moteG.style.opacity = 0;
    if(eyeCrease) eyeCrease.style.opacity = 0;
    vModeStart();
  }
  function vModeStart(){
    vStatus.textContent = 'DORMANT'; vStatus.className = 'v';
    vInteg.textContent = '100%'; vInteg.className = 'v';
    vNeural.textContent = '0.0%'; vNeural.className = 'v';
    vThreat.textContent = 'LOW'; vThreat.className = 'v';
    vTemp.textContent = '34°C'; vTemp.className = 'v';
    teleRows.forEach(function(r){ r.classList.remove('on'); });
  }

  function start(){
    cueSilent = false;
    /* FIX(titlebar): 动画开始即染深原生标题栏；揭幕时由 chromeSync.show() 还原。
       chromeSync.hide() 原本定义了却从未被调用，导致标题栏染色整段逻辑是死代码。 */
    try { chromeSync.hide() } catch (e) {}
    if(synth){ try{ synth.cancel(); }catch(e){} }
    /* 预热：首次 speak 常有 200~400ms 延迟，用一句听不见的短句先把通道顶开 */
    try{
      var warm = new SpeechSynthesisUtterance('.');
      warm.volume = 0; warm.lang = 'en-US';
      if(voVoice) warm.voice = voVoice;
      synth.speak(warm);
    }catch(e){}
    ensureAudio();
    if(actx && actx.state === 'suspended'){ actx.resume(); }
    startPad();
    reset();
    startHex();
    playing = true; done = false;
    t0 = performance.now();
    loadBoom();      /* 第一次要解码，之后直接命中缓存 */
    scheduleBoom();  /* 已经解码好的话，这里就把第二爆排进音频时钟 */
    if(rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  /* ================= 定版氛围微粒 / 眼睑折痕 ================= */
  var motes = [], eyeRim = null;
  function buildMotes(){
    moteG.innerHTML = '';
    motes.length = 0;
    for(var i=0;i<26;i++){
      var c = document.createElementNS(NS,'circle');
      c.setAttribute('r', (1.1 + Math.random()*2.3).toFixed(1));
      c.setAttribute('fill', i%3===0 ? '#FFD7AE' : (i%3===1 ? '#FF8A46' : '#FFB066'));
      c.setAttribute('opacity','0');
      moteG.appendChild(c);
      motes.push({ el:c,
        x: 600 + Math.random()*560,
        y: 930 + Math.random()*240,
        rise: 620 + Math.random()*640,
        amp: 10 + Math.random()*30,
        ph: Math.random()*6.28,
        r: Math.random() });
    }
  }
  function buildEyeRim(){
    if(!pEye) return;
    eyeRim = document.createElementNS(NS,'path');
    eyeRim.setAttribute('d', pEye.getAttribute('d'));
    eyeRim.setAttribute('class','eyeRim');
    pEye.parentNode.insertBefore(eyeRim, pEye.nextSibling);
  }

  /* ================= 初始化 ================= */
  buildSpectrum($('specL'), 26);
  buildSpectrum($('specR'), 26);
  buildDust();
  buildData();
  buildFx();
  buildRays();
  buildDebris();
  buildEmbers();
  buildStars();
  buildParticles();
  buildMotes();
  buildEyeRim();
  voLine = $('voLine'); voTxt = $('voTxt');
  initVoice();
  reset();

  /* 数据列在幕1 之后淡入 */
  var origUpdate = update;
  update = function(t){
    origUpdate(t);
    var dp = 0.30 + 0.36*seg(t,1.5,2.6);
    dcolL.style.opacity = (dp).toFixed(2);
    dcolR.style.opacity = (dp).toFixed(2);
  };

  startBtn.addEventListener('click', function(){
    mask.classList.add('out');
    setTimeout(function(){ mask.style.display = 'none'; }, 620);
    start();
  });
  replayBtn.addEventListener('click', start);
  /* SKIP：这轮只把"能点的按钮"立住 —— 跳转逻辑留到下一轮再接。
     现在点一下只给一次微光反馈，不做任何跳转。 */
  if(skipBtn){
    skipBtn.addEventListener('click', function(){
      skipBtn.classList.remove('hit');
      void skipBtn.offsetWidth;
      skipBtn.classList.add('hit');
      /* 这里只做点击微光反馈；真正的跳转由 epilogue 绑定的 skipNow() 承担 */
    });
  }

  muteBtn.addEventListener('click', function(){
    muted = !muted;
    muteBtn.setAttribute('aria-checked', String(!muted));
    muteBtn.textContent = muted ? '音效 关' : '音效 开';
    if(master) master.gain.value = muted ? 0 : MASTER_VOL;
    if(muted && synth){ try{ synth.cancel(); }catch(e){} }
    if(muted) duckBuses(false);
    if(!muted && actx) startPad();
    if(muted) stopPad();
  });

  /* ======================================================================
   * 插件胶水
   * ==================================================================== */

  /* ---- 接管标记 ----------------------------------------------------------
     宿主注入侧（index.js）和浏览器自举侧（client.js）各有一个看门狗，
     靠 __DSH_OVERDRIVE_LOADED__ 判断"运行时到底有没有真的起来"。
     没有这个标记的话，它们只能按秒数猜，而这段动画光正片就有 15 秒、
     加上定版超过 20 秒 —— 猜到 9 秒就下手，动画会被当场撕掉。 */
  try {
    ODROOT.classList.remove('dob-boot')
    ODROOT.classList.add('od-root')
    window.__DSH_OVERDRIVE_LOADED__ = true
  } catch (e) {}

  /* ---- 配置落地：音量 / 旁白 / 速度 ---- */
  var _vol = parseFloat(C.volume)
  if (isFinite(_vol) && _vol > 0) MASTER_VOL = 0.68 * Math.min(1.6, _vol)
  var _sp = parseFloat(C.speed)
  if (isFinite(_sp) && _sp >= 0.4 && _sp <= 3) OD_SPEED = _sp
  if (C.sound === false) muted = true
  if (C.voice === false) {
    /* 关掉旁白：把队列入口堵死，字幕照常出（画面叙事不依赖声音） */
    speakVO = function (i, done) { showVO(i); if (done) done() }
  }
  var _vr = parseFloat(C.voiceRate)
  if (isFinite(_vr) && _vr >= 0.5 && _vr <= 2) OD_VOICE_RATE = _vr
  var _vp = parseFloat(C.voicePitch)
  if (isFinite(_vp) && _vp >= 0 && _vp <= 2) OD_VOICE_PITCH = _vp

  /* ---- SKIP：真按钮 + Esc ---- */
  if (C.allowSkip === false) {
    if (skipBtn) skipBtn.style.display = 'none'
  } else {
    /* 标记结构万一变了也要有一只手能按下去：按钮不在就自己造一个 */
    if (!skipBtn) {
      skipBtn = document.createElement('button')
      skipBtn.id = 'skipBtn'
      skipBtn.type = 'button'
      skipBtn.className = 'skip'
      skipBtn.textContent = 'SKIP'
      skipBtn.setAttribute('aria-label', '跳过开机动画')
      ODROOT.appendChild(skipBtn)
    }
    skipBtn.style.display = ''
    /* pointerdown 比 click 更早、更不容易被上层吞掉；
       两个都绑，skipNow() 自带 odDone 去重，重复触发无副作用。 */
    skipBtn.addEventListener('pointerdown', function (e) {
      e.stopPropagation()
      skipNow()
    })
    skipBtn.addEventListener('click', function (e) {
      e.stopPropagation()
      skipNow()
    })
    /* 键盘用户：Tab 到按钮上按空格/回车 */
    skipBtn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault()
        e.stopPropagation()
        skipNow()
      }
    })
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && C.allowSkip !== false) skipNow()
  })

  /* ---- 音频解锁：浏览器策略要求先有一次用户手势 ----
     Electron 桌面端默认 no-user-gesture-required，通常一进来就有声；
     浏览器里被拦时这里补一次 resume，并把丢失的开场声补上。 */
  var unlocked = false
  function unlockAudio() {
    if (unlocked) return
    unlocked = true
    try {
      ensureAudio()
      if (actx && actx.state === 'suspended') actx.resume()
      if (!muted) startPad()
      if (playing) { loadBoom(); scheduleBoom() }
    } catch (e) { /* 解锁失败就静音播完，不影响画面 */ }
    var tip = ODROOT.querySelector('.od-unlock')
    if (tip) tip.classList.remove('on')
  }
  ;['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (t) {
    window.addEventListener(t, unlockAudio, { once: true, passive: true })
  })

  /* ---- 揭幕 ---- */
  var odDone = false, odHoldTimer = null

  function odFinish() {
    if (odDone) return
    odDone = true
    if (odHoldTimer) { clearTimeout(odHoldTimer); odHoldTimer = null }
    playing = false
    if (rafId) { cancelAnimationFrame(rafId); rafId = null }
    /* "已经播过"的标记在这里落盘：SKIP 和自动揭幕都算播过。
       Host 注入侧不会写这个标记（它只读），所以以前在 web profile 里
       刷新一次就会重播一遍；写在这里两条注入路径才一致。 */
    try {
      var md = String(C.mode || 'session')
      if (md === 'session') sessionStorage.setItem('dsh-overdrive-boot:shown', '1')
      if (md === 'daily') localStorage.setItem('dsh-overdrive-boot:day', new Date().toISOString().slice(0, 10))
    } catch (e) {}
    /* 顺序很要紧：先把遮罩撤掉，再去收音频、还原标题栏。
       反过来的话，chromeSync.show() 一旦抛异常，整个函数就在那一行中断，
       遮罩永远留在屏幕上 —— 在桌面端表现出来的就是"点 SKIP 没反应"。 */
    try {
      ODROOT.classList.add('od-gone')
      document.documentElement.classList.remove('dob-lock')
      document.documentElement.style.overflow = ''
      if (document.body) document.body.style.overflow = ''
    } catch (e) {}
    /* 500ms 淡出（与网页定稿版同一条曲线）后再整块摘除 */
    setTimeout(function () {
      if (ODROOT && ODROOT.parentNode) ODROOT.parentNode.removeChild(ODROOT)
      try { window.dispatchEvent(new CustomEvent('dsh-overdrive:done')) } catch (e) {}
    }, 560)
    /* 音频收尾：15ms 的淡出，别在揭幕那一下留个"啪" */
    try {
      if (master && actx) master.gain.setTargetAtTime(0, actx.currentTime, 0.015)
      else if (master) master.gain.value = 0
    } catch (e) {}
    try { if (synth) synth.cancel() } catch (e) {}
    try { stopBoom() } catch (e) {}
    try { stopPad() } catch (e) {}
    try { chromeSync.show() } catch (e) {}
  }

  function skipNow() {
    if (odDone) return
    try { stopBoom() } catch (e) {}
    odFinish()
  }

  /* 正片结束后必须把"一个眼神周期"放完才揭幕。
     眼睛左右瞟是 update() 里 `(amb - 0.55) % 5.6`，周期 5.6 秒；
     原来只停 3.2 秒，看到的是眼睛刚转过去就被切走 —— 观感就是"没播完"。
     与网页定稿版一致：5.6 秒周期 + 350ms 缓冲（进定版那一下还在滑行）。 */
  var OD_GAZE_CYCLE_MS = 5600
  var OD_SETTLE_MS = 350

  function odEnterAmbient() {
    var hold = parseInt(C.hold, 10)
    if (!isFinite(hold) || hold < 0) hold = DEFAULTS.hold
    var dwell = Math.max(hold, OD_GAZE_CYCLE_MS)
    var sp = parseFloat(C.speed) || 1
    var wait = (dwell + OD_SETTLE_MS) / sp
    /* 停留期间点一下画面（SKIP 按钮除外）就提前进 */
    setTimeout(function () {
      ODROOT.addEventListener('pointerdown', function (e) {
        if (skipBtn && (e.target === skipBtn || skipBtn.contains(e.target))) return
        odFinish()
      }, { once: true })
    }, 600)
    odHoldTimer = setTimeout(odFinish, wait)
  }

  /* ---- 发声被拦时给一句提示，别让用户以为"这动画就是没声" ---- */
  ;(function () {
    var tip = document.createElement('div')
    tip.className = 'od-unlock'
    tip.innerHTML = '点击任意处开启声音 · <b>CLICK FOR AUDIO</b>'
    ODROOT.appendChild(tip)
    setTimeout(function () {
      if (C.sound === false) return
      var ok = false
      try { ok = !!actx && actx.state === 'running' } catch (e) { ok = false }
      if (!ok && !odDone) tip.classList.add('on')
    }, 900)
    setTimeout(function () { tip.classList.remove('on') }, 6200)
  })()

  /* ---- 入口 ---- */
  var odT = ODQ('odt')

  if (odT !== null) {
    /* 定格出图模式：不播、不出声，把画面钉在某一秒 */
    var ft = parseFloat(odT)
    if (!isFinite(ft)) ft = 0
    mask.style.display = 'none'
    cueSilent = true
    reset()
    /* ambT 不能再夹到 TOTAL：定版里的眼神 / 呼吸都由 amb 驱动，
       夹住就永远定格在第 15 秒，?t=18 和 ?t=20 出的是同一张图。 */
    ambT = ft
    update(Math.min(ft, TOTAL))
    progBar.style.width = (Math.min(ft, TOTAL) / TOTAL * 100).toFixed(2) + '%'
  } else {
    /* 正常播放：跳过启动遮罩，直接开机 */
    mask.style.display = 'none'
    var _origAmbient = enterAmbient
    enterAmbient = function () { _origAmbient(); odEnterAmbient() }
    start()
  }

  /* ---- 硬上限：兜底放行，绝不把用户锁在黑屏里 ----
     上限必须按当前配置算，不能写死：0.4 倍速 + 16 秒定版时，
     整条时长是 (15 + 16) / 0.4 ≈ 77 秒，写死 40 秒会把正常播放砍成两半。 */
  ;(function () {
    var sp = parseFloat(C.speed) || 1
    var holdCfg = parseInt(C.hold, 10)
    if (!isFinite(holdCfg) || holdCfg < 0) holdCfg = DEFAULTS.hold
    var capMs = (15000 + Math.max(holdCfg, OD_GAZE_CYCLE_MS)) / sp + 8000
    setTimeout(function () { try { odFinish() } catch (e) {} }, capMs)
  })()
})()
