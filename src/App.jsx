import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Map as MapIcon, ClipboardList, ScanFace, BarChart2, Battery, Wifi, Signal, 
  AlertTriangle, Zap, MapPin, ChevronRight, Crosshair, Settings2, Clock, X, 
  User, ShieldCheck, ZoomIn, ZoomOut, Navigation, ChevronDown, Building,
  Filter, WifiOff, Check, Bell, Wrench, Camera, ArrowRight, CheckCircle2,
  Sparkles
} from 'lucide-react';

// ==========================================
// 全局配置与初始状态数据库
// ==========================================
const colors = {
  bg: "bg-[#0F1115]", 
  surface: "bg-[#1C1F26]", 
  primary: "text-[#00E5FF]", 
  primaryBg: "bg-[#00E5FF]",
  success: "text-[#10B981]", 
  warning: "text-[#F59E0B]", 
  error: "text-[#EF4444]", 
  offline: "text-[#6B7280]", 
  offlineBg: "bg-[#374151]",
};

// 初始地图场站数据
const INITIAL_STATIONS = [
  {
    id: 'S1', name: '光谷科创园快充站', x: 1400, y: 1400, 
    markers: [
      { id: 'A01', status: 'success', dx: -120, dy: -140, label: '正常' },
      { id: 'B02', status: 'error', dx: 150, dy: -80, label: '主控通信离线(E-042)' },
      { id: 'C03', status: 'warning', dx: -60, dy: 130, label: '枪头温度过高(W-105)' },
    ]
  },
  {
    id: 'S2', name: '南湖社区慢充站', x: 600, y: 1600,
    markers: [
      { id: 'D04', status: 'success', dx: -140, dy: -50, label: '正常' },
      { id: 'E05', status: 'warning', dx: 90, dy: 110, label: '枪头温度过高(W-105)' },
      { id: 'F06', status: 'success', dx: 160, dy: -120, label: '正常' },
    ]
  },
  {
    id: 'S3', name: '武昌火车站超充枢纽', x: 500, y: 800,
    markers: [
      { id: 'G07', status: 'success', dx: -100, dy: -100, label: '正常' },
      { id: 'H08', status: 'success', dx: 120, dy: 60, label: '正常' },
      { id: 'I09', status: 'error', dx: 0, dy: 150, label: '电表通讯异常(E-101)' },
      { id: 'J10', status: 'warning', dx: 130, dy: -130, label: '风扇异响(W-202)' },
    ]
  },
  {
    id: 'S4', name: '汉口江滩公共快充站', x: 1200, y: 500,
    markers: [
      { id: 'K11', status: 'success', dx: -150, dy: 50, label: '正常' },
      { id: 'L12', status: 'success', dx: 80, dy: -130, label: '正常' },
    ]
  },
  {
    id: 'S5', name: '楚河汉街商圈站', x: 1000, y: 1000,
    markers: [
      { id: 'M13', status: 'offline', dx: -130, dy: -130, label: '断网离线' },
      { id: 'N14', status: 'success', dx: 140, dy: 100, label: '正常' },
      { id: 'O15', status: 'success', dx: 110, dy: -100, label: '正常' },
    ]
  }
];

// 初始工单数据
const INITIAL_ORDERS = [
  { id: 'WX-202512-001', station: '光谷科创园快充站', marker: 'B02', desc: '主控通信离线 (E-042)', type: 'error', stId: 'S1', mkId: 'B02', time: '10:42' },
  { id: 'WX-202512-002', station: '武昌火车站超充枢纽', marker: 'I09', desc: '电表通讯异常 (E-101)', type: 'error', stId: 'S3', mkId: 'I09', time: '09:15' },
  { id: 'WX-202512-003', station: '光谷科创园快充站', marker: 'C03', desc: '枪头温度过高 (W-105)', type: 'warning', stId: 'S1', mkId: 'C03', time: '08:30' },
  { id: 'WX-202512-004', station: '南湖社区慢充站', marker: 'E05', desc: '枪头温度过高 (W-105)', type: 'warning', stId: 'S2', mkId: 'E05', time: '08:45' },
  { id: 'WX-202512-005', station: '武昌火车站超充枢纽', marker: 'J10', desc: '风扇异响 (W-202)', type: 'warning', stId: 'S3', mkId: 'J10', time: '07:20' },
  { id: 'WX-202512-006', station: '楚河汉街商圈站', marker: 'M13', desc: '设备网络离线', type: 'offline', stId: 'S5', mkId: 'M13', time: '11:05' }
];

// ==========================================
// 独立组件：高度丰富的数字孪生背景层
// ==========================================
const TechMapBackground = React.memo(() => {
  // 利用 useMemo 在初始化时一次性生成大量建筑矩阵，避免拖拽时卡顿
  const buildings = useMemo(() => {
    const bArray = [];
    const centers = [
      { cx: 1400, cy: 1400 }, { cx: 600, cy: 1600 }, { cx: 500, cy: 800 },
      { cx: 1200, cy: 500 }, { cx: 1000, cy: 1000 },
      { cx: 300, cy: 300 }, { cx: 1800, cy: 400 }, { cx: 1600, cy: 1800 },
      { cx: 200, cy: 1800 }, { cx: 900, cy: 1500 } // 扩展一些装饰性中心区域
    ];
    
    // 使用固定的伪随机种子，保证每次刷新地图建筑样貌一致
    let seed = 12345;
    const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

    centers.forEach(center => {
      // 每个中心区域生成 40 栋错落的建筑
      for (let i = 0; i < 40; i++) {
        const r = 30 + rand() * 250;
        const angle = rand() * Math.PI * 2;
        const x = center.cx + r * Math.cos(angle);
        const y = center.cy + r * Math.sin(angle);
        const w = 15 + rand() * 50;
        const h = 15 + rand() * 50;
        const isTall = rand() > 0.6; // 40% 概率是高楼（带顶层高亮）
        bArray.push({ x, y, w, h, isTall, rot: Math.floor(rand() * 4) * 15 });
      }
    });
    return bArray;
  }, []);

  return (
    <svg width="2000" height="2000" xmlns="http://www.w3.org/2000/svg" className="absolute top-0 left-0 pointer-events-none">
      <defs>
        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <linearGradient id="waterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0A111D" />
          <stop offset="100%" stopColor="#060C14" />
        </linearGradient>
        {/* 新增：城市基础网格 */}
        <pattern id="gridSmall" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#101724" strokeWidth="1" />
        </pattern>
        <pattern id="gridLarge" width="200" height="200" patternUnits="userSpaceOnUse">
          <path d="M 200 0 L 0 0 0 200" fill="none" stroke="#162032" strokeWidth="1.5" />
        </pattern>
      </defs>

      {/* 基础背景与网格 */}
      <rect width="2000" height="2000" fill="#080B12" />
      <rect width="2000" height="2000" fill="url(#gridSmall)" />
      <rect width="2000" height="2000" fill="url(#gridLarge)" />

      {/* 水系区域 */}
      <path d="M-100,600 C 300,700 400,200 800,400 C 1200,600 1300,200 1800,300 C 2100,350 2200,400 2200,400 L2200,-100 L-100,-100 Z" fill="url(#waterGrad)" />
      <path d="M1400,2200 C 1500,1800 1200,1600 1400,1200 C 1600,800 1800,1000 2200,600 L2200,2200 Z" fill="url(#waterGrad)" />
      <path d="M-100,1400 C 300,1450 500,1800 800,2200 L-100,2200 Z" fill="url(#waterGrad)" />
      
      {/* 新增：城市交通脉络 (次干道) */}
      <g stroke="#121A28" strokeWidth="6" fill="none" strokeLinecap="round">
        <path d="M 300 0 L 300 2000 M 700 0 L 700 2000 M 1100 0 L 1100 2000 M 1500 0 L 1500 2000 M 1900 0 L 1900 2000" />
        <path d="M 0 300 L 2000 300 M 0 700 L 2000 700 M 0 1100 L 2000 1100 M 0 1500 L 2000 1500 M 0 1900 L 2000 1900" />
        <path d="M 0 0 L 2000 2000 M 0 2000 L 2000 0" strokeWidth="15" opacity="0.5" />
      </g>

      {/* 新增：连接各核心站点的城市干道 */}
      <g stroke="#1A2436" strokeWidth="12" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 500 800 L 1000 1000 L 1400 1400" />
        <path d="M 1000 1000 L 1200 500" />
        <path d="M 600 1600 L 1000 1000" />
        <path d="M 300 300 L 500 800 L 600 1600 L 1600 1800 L 1400 1400 L 1800 400 L 1200 500 Z" />
      </g>

      {/* 粗壮的大型高架桥 */}
      <g stroke="#131B29" strokeWidth="20" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 400,-100 C 400,400 300,600 500,900 C 700,1200 600,1500 800,2100" />
        <path d="M -100,800 C 400,800 600,700 1000,900 C 1400,1100 1600,1000 2100,1100" />
        <path d="M 1600,-100 C 1500,300 1800,700 1600,1200 C 1400,1700 1200,1800 1300,2100" />
        <path d="M -100,1700 C 400,1800 800,1500 1200,1600 C 1600,1700 1800,1400 2100,1600" />
      </g>
      
      {/* 科技感发光路线 */}
      <path d="M 700,800 C 1100,500 1500,800 1400,1200 C 1300,1600 800,1500 600,1200 C 400,900 600,800 700,800 Z" stroke="#00E5FF" strokeWidth="3" strokeDasharray="15,30" fill="none" opacity="0.4" filter="url(#glow)" />
      <path d="M -100,800 C 400,800 600,700 1000,900" stroke="#10B981" strokeWidth="2" strokeDasharray="5,20" fill="none" opacity="0.3" filter="url(#glow)" />

      {/* ================= 大量生成的城市群建筑区 ================= */}
      {/* 基础楼体 */}
      <g fill="#0D1420" stroke="#1A263A" strokeWidth="1.5">
        {buildings.map((b, i) => (
          <rect key={`b-${i}`} x={b.x} y={b.y} width={b.w} height={b.h} rx="3" transform={`rotate(${b.rot}, ${b.x + b.w/2}, ${b.y + b.h/2})`} />
        ))}
      </g>
      {/* 高楼顶层高亮结构 */}
      <g fill="#131C2D" stroke="#263852" strokeWidth="1">
        {buildings.filter(b => b.isTall).map((b, i) => (
          <rect key={`t-${i}`} x={b.x + 4} y={b.y + 4} width={Math.max(b.w - 8, 5)} height={Math.max(b.h - 8, 5)} rx="2" transform={`rotate(${b.rot}, ${b.x + b.w/2}, ${b.y + b.h/2})`} />
        ))}
      </g>

      {/* 新增：场站周边的雷达探测光圈 */}
      <g fill="none" stroke="#00E5FF" opacity="0.15" strokeWidth="1.5">
        {[ {cx: 1400, cy: 1400}, {cx: 600, cy: 1600}, {cx: 500, cy: 800}, {cx: 1200, cy: 500}, {cx: 1000, cy: 1000} ].map((c, i) => (
          <React.Fragment key={`radar-${i}`}>
            <circle cx={c.cx} cy={c.cy} r="180" strokeDasharray="4 8" />
            <circle cx={c.cx} cy={c.cy} r="260" strokeDasharray="20 40" opacity="0.5" />
            <circle cx={c.cx} cy={c.cy} r="340" strokeDasharray="2 12" opacity="0.3" />
          </React.Fragment>
        ))}
      </g>

      {/* 区域文字标注 */}
      <text x="1000" y="750" fill="#202D40" fontSize="28" fontWeight="bold" transform="rotate(-10, 1000, 750)">长江大桥快速路</text>
      <text x="1450" y="1550" fill="#202D40" fontSize="24" fontWeight="bold">光谷科技走廊</text>
      <text x="250" y="1020" fill="#202D40" fontSize="24" fontWeight="bold" transform="rotate(15, 250, 1020)">珞喻路延伸段</text>
      <text x="1650" y="250" fill="#0E1A29" fontSize="48" fontWeight="bold" transform="rotate(-25, 1650, 250)">东湖自然水系</text>
    </svg>
  );
});


const StatusBar = () => {
  const [time, setTime] = useState('');
  useEffect(() => {
    const updateTime = () => {
      try {
        const beijingTime = new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Shanghai', hour12: false, hour: '2-digit', minute: '2-digit' });
        setTime(beijingTime);
      } catch (e) {
        const now = new Date();
        setTime(`${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`);
      }
    };
    updateTime(); 
    const timer = setInterval(updateTime, 10000); 
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex justify-between items-center px-6 py-3 text-white text-xs font-medium z-50 relative pointer-events-none">
      <span className="tracking-wider">{time}</span>
      <div className="flex items-center space-x-2">
        <Signal size={14} />
        <Wifi size={14} />
        <Battery size={16} />
      </div>
    </div>
  );
};

// --- GIS 地图监控模块 ---
const MapView = ({ stations, setActiveTab, targetLocation, setTargetLocation, onAIDiagnose }) => {
  const [mapState, setMapState] = useState({ x: -400, y: -400, scale: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showStationMenu, setShowStationMenu] = useState(false);
  const [selectedMarker, setSelectedMarker] = useState(null);

  const hasMovedRef = useRef(false);
  const pointerDownPosRef = useRef({ x: 0, y: 0 });

  const [activeStation, setActiveStation] = useState(stations[0]);

  useEffect(() => { 
    const initialStation = stations.find(s => s.id === 'S5') || stations[0];
    flyToStation(initialStation); 
  }, []);

  useEffect(() => {
    if (targetLocation) {
      const targetSt = stations.find(s => s.id === targetLocation.stationId);
      if (targetSt) {
        const targetMk = targetSt.markers.find(m => m.id === targetLocation.markerId);
        if (targetMk) {
          const exactX = targetSt.x + targetMk.dx;
          const exactY = targetSt.y + targetMk.dy;
          const targetScale = 1.6;

          setActiveStation(targetSt);
          setShowStationMenu(false);
          setIsTransitioning(true);
          
          setMapState({ x: 187.5 - exactX * targetScale, y: 400 - exactY * targetScale, scale: targetScale });

          setTimeout(() => {
            setIsTransitioning(false);
            setSelectedMarker(targetMk);
            setTargetLocation(null); 
          }, 500);
        }
      }
    }
  }, [targetLocation, stations]);

  const handlePointerDown = (e) => {
    if(e.target.closest('.bottom-sheet')) return;
    setIsDragging(true);
    setIsTransitioning(false); 
    setDragStart({ x: e.clientX - mapState.x, y: e.clientY - mapState.y });
    hasMovedRef.current = false;
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    if (Math.abs(e.clientX - pointerDownPosRef.current.x) > 5 || Math.abs(e.clientY - pointerDownPosRef.current.y) > 5) {
      hasMovedRef.current = true;
    }

    let nextX = e.clientX - dragStart.x;
    let nextY = e.clientY - dragStart.y;
    const limitX = 375 - 2000 * mapState.scale;
    const limitY = 812 - 2000 * mapState.scale;

    if (nextX > 0) nextX = nextX * 0.3;
    else if (nextX < limitX) nextX = limitX + (nextX - limitX) * 0.3;
    if (nextY > 0) nextY = nextY * 0.3;
    else if (nextY < limitY) nextY = limitY + (nextY - limitY) * 0.3;

    setMapState(prev => ({ ...prev, x: nextX, y: nextY }));
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);

    let finalX = mapState.x;
    let finalY = mapState.y;
    const limitX = 375 - 2000 * mapState.scale;
    const limitY = 812 - 2000 * mapState.scale;
    let needsSnap = false;

    if (finalX > 0) { finalX = 0; needsSnap = true; }
    else if (finalX < limitX) { finalX = limitX; needsSnap = true; }
    if (finalY > 0) { finalY = 0; needsSnap = true; }
    else if (finalY < limitY) { finalY = limitY; needsSnap = true; }

    if (needsSnap) {
      setIsTransitioning(true);
      setMapState(prev => ({ ...prev, x: finalX, y: finalY }));
      setTimeout(() => setIsTransitioning(false), 300);
    }
  };

  const handleZoom = (direction) => {
    setIsTransitioning(true);
    setMapState(prev => {
      const factor = direction === 'in' ? 1.4 : 0.7;
      let newScale = Math.max(0.45, Math.min(prev.scale * factor, 2.0)); 

      const cx = 187.5; const cy = 400;   
      let newX = cx - (cx - prev.x) * (newScale / prev.scale);
      let newY = cy - (cy - prev.y) * (newScale / prev.scale);
      const limitX = 375 - 2000 * newScale;
      const limitY = 812 - 2000 * newScale;
      
      newX = Math.min(0, Math.max(limitX, newX));
      newY = Math.min(0, Math.max(limitY, newY));

      return { x: newX, y: newY, scale: newScale };
    });
    setTimeout(() => setIsTransitioning(false), 300);
  };

  const flyToStation = (station, zoomLevel = 1.1) => {
    setActiveStation(station);
    setShowStationMenu(false);
    setIsTransitioning(true);
    setMapState({
      x: 187.5 - station.x * zoomLevel,
      y: 400 - station.y * zoomLevel,
      scale: zoomLevel
    });
    setTimeout(() => setIsTransitioning(false), 500);
  };

  return (
    <div className="relative h-full w-full bg-[#0A0D14] overflow-hidden flex flex-col">
      <div className="absolute top-[16px] left-[68px] right-4 z-20 flex justify-between items-start pointer-events-none">
        <div className="relative pointer-events-auto">
          <button 
            onClick={() => setShowStationMenu(!showStationMenu)}
            className="bg-[#1C1F26]/90 backdrop-blur-md pl-3 pr-2 py-2.5 rounded-2xl border border-gray-700 flex items-center shadow-2xl transition-all active:scale-95"
          >
            <div className="bg-[#00E5FF]/10 p-1.5 rounded-lg mr-2">
              <MapPin size={16} className={colors.primary} />
            </div>
            <div className="flex flex-col items-start mr-2">
              <span className="text-[10px] text-gray-400 font-medium">当前监控区域</span>
              <span className="text-sm text-gray-100 font-bold">{activeStation.name}</span>
            </div>
            <ChevronDown size={16} className={`text-gray-400 transition-transform ${showStationMenu ? 'rotate-180' : ''}`} />
          </button>
          
          {showStationMenu && (
            <div className="absolute top-full left-0 mt-2 w-[220px] bg-[#1C1F26]/95 backdrop-blur-xl border border-gray-700 rounded-2xl shadow-2xl overflow-hidden py-2 animate-[fade-in-up_0.3s_ease-out]">
              {stations.map(st => (
                <button 
                  key={st.id}
                  onClick={() => flyToStation(st)}
                  className={`w-full text-left px-4 py-3 flex items-center space-x-3 hover:bg-gray-800 transition-colors ${activeStation.id === st.id ? 'bg-[#00E5FF]/10' : ''}`}
                >
                  <Building size={16} className={activeStation.id === st.id ? colors.primary : 'text-gray-500'} />
                  <span className={`text-sm font-medium ${activeStation.id === st.id ? colors.primary : 'text-gray-300'} truncate`}>{st.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="absolute right-4 top-1/3 z-20 flex flex-col space-y-3 pointer-events-none">
        <button onClick={() => flyToStation(activeStation)} className="bg-[#1C1F26]/90 backdrop-blur p-3 rounded-full border border-gray-700 shadow-xl text-gray-300 hover:text-[#00E5FF] transition-colors pointer-events-auto">
          <Navigation size={20} />
        </button>
        <div className="bg-[#1C1F26]/90 backdrop-blur rounded-full border border-gray-700 shadow-xl flex flex-col overflow-hidden pointer-events-auto">
          <button onClick={() => handleZoom('in')} className="p-3 text-gray-300 hover:text-[#00E5FF] hover:bg-gray-800 transition-colors border-b border-gray-700/50">
            <ZoomIn size={20} />
          </button>
          <button onClick={() => handleZoom('out')} className="p-3 text-gray-300 hover:text-[#00E5FF] hover:bg-gray-800 transition-colors">
            <ZoomOut size={20} />
          </button>
        </div>
      </div>

      <div 
        className="absolute inset-0 z-0 touch-none select-none cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <div 
          className={`absolute top-0 left-0 w-[2000px] h-[2000px] origin-top-left ${isTransitioning ? 'transition-transform duration-500 ease-out' : ''}`}
          style={{ transform: `translate(${mapState.x}px, ${mapState.y}px) scale(${mapState.scale})` }}
        >
          {/* 调用独立优化后的极客地图背景 */}
          <TechMapBackground />

          {stations.map(station => (
            <div key={station.id}>
              <div 
                className="absolute rounded-full border border-dashed border-[#00E5FF]/20 bg-[#00E5FF]/5 pointer-events-none flex items-center justify-center"
                style={{ left: station.x - 150, top: station.y - 150, width: 300, height: 300 }}
              >
                <div className="bg-[#1C1F26]/80 backdrop-blur px-3 py-1.5 rounded border border-gray-700 text-gray-300 font-bold text-sm shadow-xl">
                  {station.name}
                </div>
              </div>
              
              {station.markers.map(marker => {
                const isError = marker.status === 'error';
                const isWarning = marker.status === 'warning';
                const isOffline = marker.status === 'offline';
                
                let dotColor = '#10B981'; 
                let shadowColor = 'shadow-[0_0_15px_#10B981]';
                let textColor = 'text-green-400';
                let borderColor = 'border-green-500/40';
                let pingBg = 'bg-green-500/20';

                if (isError) {
                  dotColor = '#EF4444'; shadowColor = 'shadow-[0_0_20px_#EF4444]';
                  textColor = 'text-red-400'; borderColor = 'border-red-500/40'; pingBg = 'bg-red-500/30';
                } else if (isWarning) {
                  dotColor = '#F59E0B'; shadowColor = 'shadow-[0_0_15px_#F59E0B]';
                  textColor = 'text-yellow-400'; borderColor = 'border-yellow-500/40'; pingBg = 'bg-yellow-500/20';
                } else if (isOffline) {
                  dotColor = '#4B5563'; shadowColor = 'shadow-none';
                  textColor = 'text-gray-400'; borderColor = 'border-gray-600/40'; pingBg = 'hidden';
                }

                return (
                  <div 
                    key={marker.id}
                    className="absolute z-10" 
                    style={{ left: station.x + marker.dx, top: station.y + marker.dy }}
                    onPointerUp={(e) => { 
                      if (!hasMovedRef.current) {
                        e.stopPropagation(); 
                        setSelectedMarker(marker); 
                      }
                    }}
                  >
                    <div className="relative flex justify-center items-center cursor-pointer group hover:scale-110 transition-transform">
                      {!isOffline && <div className={`absolute w-12 h-12 ${pingBg} rounded-full animate-ping opacity-75`}></div>}
                      <div className={`w-[14px] h-[14px] rounded-full border-2 border-white ${shadowColor}`} style={{ backgroundColor: dotColor }}></div>
                      
                      <div className={`absolute top-6 flex flex-col items-center pointer-events-none`}>
                        <span className={`whitespace-nowrap font-bold bg-[#151921]/90 backdrop-blur px-2 py-1 rounded shadow-lg border ${borderColor} ${textColor} text-[11px]`}>
                          {marker.id} {isError || isWarning || isOffline ? marker.label : ''}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {selectedMarker && (
        <div className="absolute inset-0 bg-black/40 z-30 transition-opacity backdrop-blur-sm bottom-sheet" onClick={() => setSelectedMarker(null)} />
      )}
      
      <div 
        className={`absolute bottom-0 left-0 right-0 ${colors.surface} rounded-t-[30px] transition-transform duration-300 transform ${selectedMarker ? 'translate-y-0' : 'translate-y-[120%]'} shadow-[0_-20px_40px_rgba(0,0,0,0.7)] border-t border-gray-700 p-6 z-40 pb-[120px] -mb-[20px] bottom-sheet`}
      >
        <button onClick={() => setSelectedMarker(null)} className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white bg-gray-800 rounded-full">
          <X size={16} />
        </button>
        <div className="w-12 h-1.5 bg-gray-600 rounded-full mx-auto mb-5"></div>
        
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center space-x-2 mb-1">
              {selectedMarker?.status === 'error' && <AlertTriangle size={20} className={colors.error} />}
              <h3 className="text-xl font-bold text-white">{selectedMarker?.id || '设备'} 直流快充桩</h3>
            </div>
            <p className="text-sm text-gray-400">当前状态: {selectedMarker?.label}</p>
          </div>
          {selectedMarker?.status === 'error' && (
            <div className="bg-red-500/10 px-3 py-1.5 rounded-lg border border-red-500/30">
              <span className="text-xs font-bold text-red-400">严重警告</span>
            </div>
          )}
        </div>
        
        <div className="bg-[#0F1115] p-4 rounded-2xl mb-5 border border-gray-800 relative">
          {(selectedMarker?.status === 'error' || selectedMarker?.status === 'warning') && (
            <button 
              onClick={() => onAIDiagnose(selectedMarker?.label)} 
              className="absolute top-3 right-3 text-[#00E5FF] bg-[#00E5FF]/10 px-2 py-1 rounded text-[10px] font-bold border border-[#00E5FF]/30 flex items-center hover:bg-[#00E5FF]/20 transition-colors z-10"
            >
              <Sparkles size={12} className="mr-1"/> ✨ AI 分析
            </button>
          )}
          <p className="text-sm text-gray-300 leading-relaxed pr-20">
            {selectedMarker?.status === 'error' ? 
              <><span className="text-[#00E5FF] font-bold">建议动作：</span>系统检测到异常，请前往现场进行硬件重启并核查通信线束。</> : 
              selectedMarker?.status === 'warning' ?
              <><span className="text-[#F59E0B] font-bold">预警提示：</span>设备存在潜在风险，请持续关注指标变化或安排例行巡检。</> :
              selectedMarker?.status === 'offline' ?
              <><span className="text-[#6B7280] font-bold">离线提示：</span>设备与服务器断开连接，请检查网络模块或供电状态。</> :
              <><span className="text-[#10B981] font-bold">设备正常：</span>当前设备各项指标平稳，暂无需运维介入。</>
            }
          </p>
        </div>
        
        {(selectedMarker?.status === 'error' || selectedMarker?.status === 'warning' || selectedMarker?.status === 'offline') && (
          <div className="flex space-x-3">
            <button 
              onClick={() => setSelectedMarker(null)}
              className="flex-1 py-4 rounded-xl bg-gray-800 text-white font-medium hover:bg-gray-700 transition-colors">
              忽略
            </button>
            <button 
              onClick={() => {setActiveTab('orders'); setSelectedMarker(null);}}
              className={`flex-[2] py-4 rounded-xl ${colors.primaryBg} text-gray-900 font-bold text-base shadow-[0_0_20px_rgba(0,229,255,0.4)] hover:brightness-110 transition-all flex justify-center items-center space-x-2`}>
              <span>生成工单</span>
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// --- 工单管理模块 ---
const OrdersView = ({ orders, setActiveTab, setTargetLocation, startTutorial, onAIDiagnose }) => {
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [sortMode, setSortMode] = useState('priority'); 

  // 当没有工单时，展示庆祝空状态
  if (orders.length === 0) {
    return (
      <div className="p-6 h-full flex flex-col items-center justify-center bg-[#0A0D14] pb-[90px]">
        <div className="bg-[#10B981]/10 p-6 rounded-full mb-6 shadow-[0_0_50px_rgba(16,185,129,0.2)] animate-[fade-in-up_0.5s_ease-out]">
          <CheckCircle2 size={80} className="text-[#10B981]" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-3 animate-[fade-in-up_0.6s_ease-out]">全区设备运行正常</h2>
        <p className="text-sm text-gray-400 text-center max-w-[250px] leading-relaxed animate-[fade-in-up_0.7s_ease-out]">
          干得漂亮！所有告警工单均已攻克，当前无需运维介入。
        </p>
      </div>
    );
  }

  let displayOrders = [...orders];
  let groupedOrders = null;

  if (sortMode === 'priority') {
    const priorityScore = { error: 1, warning: 2, offline: 3 };
    displayOrders.sort((a, b) => priorityScore[a.type] - priorityScore[b.type] || b.time.localeCompare(a.time));
  } else if (sortMode === 'time') {
    displayOrders.sort((a, b) => b.time.localeCompare(a.time));
  } else if (sortMode === 'station') {
    groupedOrders = displayOrders.reduce((acc, order) => {
      if (!acc[order.station]) acc[order.station] = [];
      acc[order.station].push(order);
      return acc;
    }, {});
  }

  const renderOrderCard = (order, hideStationName = false) => {
    const isError = order.type === 'error';
    const isWarning = order.type === 'warning';
    const isOffline = order.type === 'offline';
    
    let borderColor = 'border-gray-700/50';
    let sideColor = 'bg-gray-600';
    let tagBg = 'bg-gray-800';
    let tagText = 'text-gray-400';
    let tagLabel = '普通任务';
    let iconColor = 'text-gray-400';
    let IconComponent = AlertTriangle;

    if (isError) {
      borderColor = 'border-red-500/20'; sideColor = 'bg-red-500';
      tagBg = 'bg-red-500/10'; tagText = 'text-red-400'; tagLabel = '紧急故障';
      iconColor = 'text-red-400';
    } else if (isWarning) {
      borderColor = 'border-yellow-500/20'; sideColor = 'bg-yellow-500';
      tagBg = 'bg-yellow-500/10'; tagText = 'text-yellow-400'; tagLabel = '持续警告';
      iconColor = 'text-yellow-400';
    } else if (isOffline) {
       borderColor = 'border-gray-500/20'; sideColor = 'bg-gray-500';
       tagBg = 'bg-gray-500/10'; tagText = 'text-gray-400'; tagLabel = '网络断开';
       iconColor = 'text-gray-400';
       IconComponent = WifiOff;
    }

    return (
      <div key={order.id} className={`${colors.surface} rounded-2xl p-5 mb-4 border ${borderColor} relative overflow-hidden transition-all duration-300 hover:border-gray-500/50`}>
        <div className={`absolute top-0 left-0 w-1 h-full ${sideColor}`}></div>
        
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-mono text-gray-400 bg-[#0F1115] px-2 py-1 rounded">{order.id}</span>
            <span className="text-xs font-mono text-gray-500 bg-gray-800/50 px-2 py-1 rounded">{order.time}</span>
          </div>
          <span className={`flex items-center text-[10px] font-bold ${tagText} ${tagBg} px-2 py-1 rounded`}>
            {tagLabel}
          </span>
        </div>
        
        <h3 className="text-base font-bold text-white mb-1">
          {hideStationName ? `${order.marker} 直流终端` : `${order.station} - ${order.marker}桩`}
        </h3>
        
        <div className="flex justify-between items-start mb-4 mt-1">
          <p className={`text-sm ${iconColor} font-medium flex items-center`}>
            <IconComponent size={14} className="mr-1.5" /> {order.desc}
          </p>
          {(isError || isWarning) && (
            <button 
              onClick={() => onAIDiagnose(order.desc)} 
              className="text-[10px] font-bold text-[#00E5FF] bg-[#00E5FF]/10 px-2 py-1 rounded border border-[#00E5FF]/30 flex items-center shrink-0 ml-2 hover:bg-[#00E5FF]/20 transition-colors"
            >
              <Sparkles size={12} className="mr-1"/> ✨ AI 助手
            </button>
          )}
        </div>
        
        <div className="flex space-x-3">
          {isError ? (
            <button onClick={() => startTutorial(order)} className={`flex-[2] py-2.5 rounded-xl ${colors.primaryBg} text-gray-900 font-bold text-sm shadow-md transition-transform active:scale-95`}>
              立即处理
            </button>
          ) : isOffline ? (
            <button onClick={() => startTutorial(order)} className={`flex-[2] py-2.5 rounded-xl bg-gray-800 text-gray-300 font-bold text-sm transition-transform active:scale-95`}>
              检查网络
            </button>
          ) : (
            <button onClick={() => startTutorial(order)} className={`flex-[2] py-2.5 rounded-xl bg-[#00E5FF]/10 text-[#00E5FF] border border-[#00E5FF]/30 font-bold text-sm transition-transform active:scale-95`}>
              检修指引
            </button>
          )}
          <button 
            onClick={() => { 
              setTargetLocation({ stationId: order.stId, markerId: order.mkId }); 
              setActiveTab('map'); 
            }} 
            className="flex-1 py-2.5 rounded-xl bg-gray-700 text-white font-medium text-sm flex justify-center items-center hover:bg-gray-600 transition-colors"
          >
            <MapPin size={16} />
          </button>
        </div>
      </div>
    );
  };

  const handleSortChange = (mode) => {
    setSortMode(mode);
    setShowFilterMenu(false);
  };

  return (
    <div className="p-6 h-full overflow-y-auto pb-[90px]" style={{ msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
      <div className="flex justify-between items-end mb-6 relative">
        <div>
          <h2 className="text-2xl font-bold text-white mb-1">待处理工单</h2>
          <p className="text-sm text-gray-400">当前共有 <span className="text-[#00E5FF] font-bold">{orders.length}</span> 项任务</p>
        </div>
        
        <div className="relative">
          <button 
            onClick={() => setShowFilterMenu(!showFilterMenu)}
            className={`p-2 rounded-full border transition-colors ${showFilterMenu ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-white'}`}
          >
            <Filter size={20} />
          </button>
          
          {showFilterMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowFilterMenu(false)}></div>
              <div className="absolute right-0 top-12 w-44 bg-[#1C1F26]/95 backdrop-blur-xl border border-gray-700 rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] overflow-hidden py-1 z-50 animate-[fade-in-up_0.2s_ease-out]">
                <button onClick={() => handleSortChange('priority')} className={`w-full text-left px-4 py-3 text-sm flex items-center justify-between transition-colors ${sortMode === 'priority' ? 'text-[#00E5FF] bg-gray-800/50' : 'text-gray-300 hover:bg-gray-800'}`}>
                  <span>按优先级排序</span>
                  {sortMode === 'priority' && <Check size={14} />}
                </button>
                <button onClick={() => handleSortChange('time')} className={`w-full text-left px-4 py-3 text-sm flex items-center justify-between transition-colors border-t border-gray-800/50 ${sortMode === 'time' ? 'text-[#00E5FF] bg-gray-800/50' : 'text-gray-300 hover:bg-gray-800'}`}>
                  <span>按最新时间</span>
                  {sortMode === 'time' && <Check size={14} />}
                </button>
                <button onClick={() => handleSortChange('station')} className={`w-full text-left px-4 py-3 text-sm flex items-center justify-between transition-colors border-t border-gray-800/50 ${sortMode === 'station' ? 'text-[#00E5FF] bg-gray-800/50' : 'text-gray-300 hover:bg-gray-800'}`}>
                  <span>按场站分组</span>
                  {sortMode === 'station' && <Check size={14} />}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div key={sortMode} className="animate-[fade-in-up_0.3s_ease-out]">
        {sortMode === 'station' ? (
          Object.entries(groupedOrders).map(([station, statOrders]) => (
            <div key={station} className="mb-6 p-1.5 rounded-[20px] border border-gray-700/60 bg-[#13161C] shadow-inner">
              <div className="px-4 py-3 border-b border-gray-800/80 mb-3 flex items-center justify-between">
                <div className="flex items-center">
                  <Building size={16} className="text-[#00E5FF] mr-2" />
                  <span className="text-sm font-bold text-gray-200">{station}</span>
                </div>
                <span className="text-[10px] text-gray-500 bg-gray-800 px-2 py-0.5 rounded-full">{statOrders.length} 项</span>
              </div>
              <div className="px-2">
                {statOrders.map(order => renderOrderCard(order, true))}
              </div>
            </div>
          ))
        ) : (
          displayOrders.map(order => renderOrderCard(order, false))
        )}
      </div>
    </div>
  );
};

// --- 极致重构：鼠标+手势双支持翻页引擎 / 纯净左上角排版 ---
const GuideView = ({ viewMode, tutorialData, setActiveTab, startTutorial, activeTab, orders, onComplete }) => {
  const videoRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [showScanningText, setShowScanningText] = useState(true);
  
  const [currentStep, setCurrentStep] = useState(0);
  
  const touchStartX = useRef(null);
  const touchEndX = useRef(null);
  const isMouseDown = useRef(false);

  const [showManualInput, setShowManualInput] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [inputError, setInputError] = useState('');

  useEffect(() => {
    let textTimer;
    let currentStream = null;
    let isActive = true; 
    
    if (viewMode === 'scan' && activeTab === 'guide') {
      setShowScanningText(true);
      textTimer = setTimeout(() => setShowScanningText(false), 5000);

      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
          .then((stream) => {
            if (!isActive) {
              stream.getTracks().forEach(track => track.stop());
              return;
            }
            currentStream = stream;
            if (videoRef.current) {
              videoRef.current.srcObject = stream;
              setCameraActive(true);
            }
          })
          .catch((err) => console.log("无法调用摄像头，使用后备网格", err));
      }
    }

    return () => {
      isActive = false; 
      clearTimeout(textTimer);
      if (currentStream) currentStream.getTracks().forEach(track => track.stop());
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
      setCameraActive(false);
    };
  }, [viewMode, activeTab]);

  const getTutorialSteps = (desc) => {
    if (desc && desc.includes('主控通信离线')) {
      return [
        { title: "看日志，带模块", desc: "查后台确认是单桩故障；带齐万用表、备用SIM卡和通信主板出发。", img: "1-1.jpg" },
        { title: "查天线，插拔卡", desc: "到场先看外部天线坏没坏；开柜门重插SIM卡，重建各线束接头。", img: "1-2.jpg" },
        { title: "量电压，看网灯", desc: "万用表测量主板供电（12V/24V）正不正常；看网络灯状态判断是死机还是没信号。", img: "1-3.jpg" },
        { title: "先重启，后换件", desc: "拉空开断电3分钟冷启动；如果仍连不上且供电正常，直接按原样替换通信模块。", img: "1-4.jpg" },
        { title: "配参数，扫码充", desc: "配好新模块参数，看后台变“正常”；最后一定扫码实充一次，能传数据就结单。", img: "1-5.jpg" }
      ];
    } else if (desc && desc.includes('电表通讯异常')) {
      return [
        { title: "看后台，带好件", desc: "确认单枪或整桩报错，携带万用表、螺丝刀及备用电表前往现场。", img: "2-1.jpg" },
        { title: "看屏幕，查供电", desc: "电表黑屏查电源线；亮屏但通讯灯不闪，则需排查通讯线路或主板。", img: "2-2.jpg" },
        { title: "查接线，拧螺丝", desc: "排查RS485通讯线：线头是否松动、A/B极是否接反、有无破皮短路。", img: "2-3.jpg" },
        { title: "对参数，看地址", desc: "检查电表“通讯地址”和“波特率”是否与主控板匹配（新电表极易设错）。", img: "2-4.jpg" },
        { title: "换新表，测走字", desc: "若接线与参数无误，直接更换电表。实充测试确认后台“走字”计费，拍照结单。", img: "2-5.jpg" }
      ];
    } else if (desc && desc.includes('枪头温度过高')) {
      return [
        { title: "紧急停机，带备件", desc: "后台停充防烧毁；携带测温枪、清洁剂及备用枪线赴现场。", img: "3-1.jpg" },
        { title: "查外观，看端子", desc: "检查外壳有无烧融；排查内部端子(DC+/DC-)是否发黑、氧化或积灰。", img: "3-2.jpg" },
        { title: "测阻值，查压接", desc: "断电测量端子接触电阻；检查枪线与枪头内部压接螺丝是否松动。", img: "3-3.jpg" },
        { title: "轻度洗，重度换", desc: "轻微氧化用清洁剂除锈；端子烧黑或传感器损坏则整体更换枪线。", img: "3-4.jpg" },
        { title: "实充复测，看数据", desc: "接车实充复核物理温度；确认后台温度平稳在安全范围(<90℃)，拍照结单。", img: "3-5.jpg" }
      ];
    } else if (desc && desc.includes('风扇异响')) {
      return [
        { title: "停机断电，带备件", desc: "定位异响并拉空开断电；携带螺丝刀、毛刷及同规格备用风扇赴现场。", img: "4-1.jpg" },
        { title: "查干涉，清异物", desc: "开柜门排查是否有松脱线束或标签打到叶片；清理风口周边杂物。", img: "4-2.jpg" },
        { title: "拨扇叶，查磨损", desc: "手动拨动扇叶；若有明显卡顿、金属摩擦声或轴心晃动，即为轴承磨损。", img: "4-3.jpg" },
        { title: "清积灰，紧螺丝", desc: "若转动正常，清扫扇叶积灰以防动平衡失效，并紧固四周螺丝排除共振。", img: "4-4.jpg" },
        { title: "换新件，通电测", desc: "若轴承损坏直接换新并理线；通电试机，确认声音恢复平顺后拍照结单。", img: "4-5.jpg" }
      ];
    } else if (desc && desc.includes('设备网络离线')) {
      return [
        { title: "判范围，带备件", desc: "查后台确认单台或全网掉电；带齐万用表、备用空开及开关电源模块赴现场。", img: "5-1.jpg" },
        { title: "看屏幕，定方向", desc: "观察屏幕与指示灯状态。若全黑无显示，立刻锁定为供电故障而非网络问题。", img: "5-2.jpg" },
        { title: "测交流，查空开", desc: "测进线交流电(380/220V)。若无电，检查并复位跳闸的内部总空开或防雷器。", img: "5-3.jpg" },
        { title: "量直流，换电源", desc: "交流正常但主板无电时，测辅助开关电源有无12V/24V输出；若损坏直接换新电源。", img: "5-4.jpg" },
        { title: "等亮屏，看上线", desc: "恢复供电等待系统自检亮屏；确认后台状态由“离线”转为“待机”，拍照结单。", img: "5-5.jpg" }
      ];
    }
    return [
      { title: "现场断电安全检查", desc: "到达现场后，务必首先断开对应设备空开，并悬挂安全警示牌。" },
      { title: "外观与线束排查", desc: "检查设备外观有无物理破损，内部核心线束有无松动或烧焦痕迹。" },
      { title: "更换损坏模块并测试", desc: "按规范替换受损部件，上电重启，观察指示灯与后台状态同步情况。" }
    ];
  };

  const steps = getTutorialSteps(tutorialData?.desc);

  const safeStep = currentStep >= steps.length ? 0 : currentStep;
  const current = steps[safeStep] || steps[0]; 
  const currentImageSrc = current.img || "1.jpg";

  const processSwipe = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const distance = touchStartX.current - touchEndX.current;
    const minSwipeDistance = 40; 

    if (distance > minSwipeDistance && safeStep < steps.length - 1) {
      setCurrentStep(safeStep + 1); 
    } else if (distance < -minSwipeDistance && safeStep > 0) {
      setCurrentStep(safeStep - 1); 
    }
    
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const handleTouchStart = (e) => { touchStartX.current = e.targetTouches[0].clientX; };
  const handleTouchMove = (e) => { touchEndX.current = e.targetTouches[0].clientX; };
  const handleTouchEnd = () => processSwipe();

  const handleMouseDown = (e) => { isMouseDown.current = true; touchStartX.current = e.clientX; };
  const handleMouseMove = (e) => { if (!isMouseDown.current) return; touchEndX.current = e.clientX; };
  const handleMouseUp = () => { 
    if (!isMouseDown.current) return; 
    isMouseDown.current = false; 
    processSwipe(); 
  };
  const handleMouseLeave = () => { 
    if (isMouseDown.current) {
      isMouseDown.current = false; 
      processSwipe(); 
    }
  };

  useEffect(() => {
    setCurrentStep(0);
  }, [tutorialData]);

  if (viewMode === 'scan') {
    return (
      <div className="p-6 h-full flex flex-col relative overflow-hidden pb-[82px]">
        <h2 className="text-2xl font-bold text-white mb-2">设备检修指引</h2>
        <p className="text-sm text-gray-400 mb-6">利用图片指引技术辅助硬件拆解</p>

        <div className="flex-1 relative w-full bg-black rounded-3xl border-4 border-[#1C1F26] shadow-2xl overflow-hidden flex flex-col items-center justify-center mb-2">
          <div className="absolute inset-0">
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover opacity-70"></video>
            {!cameraActive && (
              <div className="absolute inset-0 bg-[#0F1115]" style={{ backgroundImage: 'linear-gradient(#1C1F26 1px, transparent 1px), linear-gradient(90deg, #1C1F26 1px, transparent 1px)', backgroundSize: '30px 30px' }}></div>
            )}
          </div>
          
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none">
            <div className="relative w-48 h-48 border-2 border-[#00E5FF]/40 border-dashed rounded-2xl flex items-center justify-center overflow-hidden shadow-[0_0_30px_rgba(0,229,255,0.1)]">
              <div className="absolute inset-0 bg-[#00E5FF]/10 backdrop-blur-[2px]"></div>
              <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-[#00E5FF] rounded-tl-2xl -m-1"></div>
              <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-[#00E5FF] rounded-tr-2xl -m-1"></div>
              <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-[#00E5FF] rounded-bl-2xl -m-1"></div>
              <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-[#00E5FF] rounded-br-2xl -m-1"></div>
              
              <div className="absolute top-0 left-0 w-full h-1 bg-[#00E5FF] shadow-[0_0_15px_#00E5FF] animate-[scan_2s_linear_infinite]"></div>

              <div className={`absolute transition-opacity duration-1000 ${showScanningText ? 'opacity-100' : 'opacity-0'}`}>
                <span className="text-[#00E5FF] text-xs font-bold tracking-widest animate-pulse flex items-center flex-col text-center">
                  <Camera size={24} className="mb-2 opacity-80" />
                  初始化视觉引擎
                </span>
              </div>
            </div>
            
            <p className="mt-8 text-[#00E5FF] text-xs font-medium tracking-wide bg-[#00E5FF]/10 border border-[#00E5FF]/30 px-4 py-1.5 rounded-full backdrop-blur">
              请将镜头对准充电桩铭牌
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-center pb-4">
          <button 
            onClick={() => {
              setShowManualInput(true);
              setInputError('');
            }} 
            className="text-xs text-gray-500 font-medium hover:text-gray-300 underline tracking-wider transition-colors"
          >
            无法扫描？尝试手动输入编码
          </button>
        </div>

        {showManualInput && (
          <div className="absolute inset-0 z-[60] flex flex-col justify-end">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={() => setShowManualInput(false)}></div>
            <div className="relative bg-[#1C1F26]/95 backdrop-blur-2xl border-t border-gray-800 rounded-t-[40px] p-8 pt-10 pb-[100px] shadow-[0_-20px_40px_rgba(0,0,0,0.7)] animate-[fade-in-up_0.3s_ease-out]">
              <button onClick={() => setShowManualInput(false)} className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white bg-gray-800 rounded-full">
                <X size={16} />
              </button>
              <div className="w-12 h-1.5 bg-gray-600 rounded-full mx-auto mb-6 absolute top-3 left-1/2 -translate-x-1/2"></div>
              
              <h2 className="text-xl font-bold text-white mb-2">手动输入编码</h2>
              <p className="text-sm text-gray-400 mb-6">请输入充电桩铭牌上的设备终端号</p>
              
              <div className="space-y-6">
                <div>
                  <div className="relative">
                    <Zap size={18} className="absolute left-4 top-3.5 text-gray-500" />
                    <input 
                      type="text" 
                      placeholder="例如: B02, I09" 
                      value={manualCode}
                      onChange={(e) => {
                        setManualCode(e.target.value);
                        setInputError('');
                      }}
                      className={`w-full bg-[#0F1115] border ${inputError ? 'border-red-500' : 'border-gray-700'} rounded-xl pl-11 pr-4 py-3.5 text-sm font-mono text-white focus:outline-none focus:border-[#00E5FF] transition-colors uppercase`} 
                    />
                  </div>
                  {inputError && <p className="text-red-400 text-xs mt-2 ml-1">{inputError}</p>}
                </div>
                
                <button 
                  onClick={() => {
                    const code = manualCode.trim().toUpperCase();
                    const matchedOrder = orders.find(o => o.marker === code);
                    if (matchedOrder) {
                      setShowManualInput(false);
                      startTutorial(matchedOrder);
                      setManualCode('');
                      setInputError('');
                    } else {
                      setInputError('未找到该设备的报错工单，可能已修复或编码有误');
                    }
                  }}
                  className="w-full py-4 mt-2 rounded-xl bg-[#00E5FF] text-gray-900 font-bold text-base shadow-[0_0_20px_rgba(0,229,255,0.4)] hover:brightness-110 transition-all active:scale-95 flex justify-center items-center"
                >
                  验证并进入指引
                </button>
              </div>
            </div>
          </div>
        )}
        <style>{`@keyframes scan { 0% { top: 0; } 50% { top: 100%; } 100% { top: 0; } }
                  @keyframes fade-in { 0% { opacity: 0.4; } 100% { opacity: 1; } }`}</style>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col relative overflow-hidden bg-[#0A0D14] pb-[82px]">
      <div className="flex items-center justify-between pt-6 px-5 pb-2 z-20">
        <div className="flex items-center text-[#00E5FF] bg-[#00E5FF]/10 px-3 py-1.5 rounded-full border border-[#00E5FF]/20 shadow-md">
          <Wrench size={14} className="mr-1.5" />
          <span className="text-xs font-bold truncate max-w-[200px]">
            {tutorialData?.station || '设备'} - 指引
          </span>
        </div>
        <button onClick={() => setActiveTab('orders')} className="p-2 bg-gray-800 rounded-full text-gray-400 hover:text-white transition-colors shadow-lg">
          <X size={16} />
        </button>
      </div>

      <div className="px-5 py-2 shrink-0 animate-[fade-in-up_0.4s_ease-out]" key={`title-${safeStep}`}>
        <div className="inline-block bg-[#00E5FF]/20 border border-[#00E5FF]/30 px-2 py-0.5 rounded text-[10px] font-bold text-[#00E5FF] mb-2 shadow-[0_0_10px_rgba(0,229,255,0.2)]">
          Step 0{safeStep + 1}
        </div>
        <h3 className="text-2xl font-black text-white tracking-wide">{current.title}</h3>
      </div>

      <div 
        className="flex-1 relative mx-4 mb-2 mt-1 rounded-[32px] overflow-hidden border border-gray-800 shadow-2xl cursor-grab active:cursor-grabbing bg-black"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      >
        <img 
          key={currentImageSrc}
          src={currentImageSrc} 
          onError={(e) => { e.target.onerror = null; e.target.src = "https://images.unsplash.com/photo-1620060938743-3edc42661d9a?q=80&w=800&auto=format&fit=crop"; }}
          alt="设备图" 
          className="w-full h-full object-cover pointer-events-none animate-[fade-in_0.4s_ease-out]" 
        />
        
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent pt-20 pb-[40px] px-6 pointer-events-none">
          <p key={`desc-${safeStep}`} className="text-[12px] text-gray-200 font-medium leading-relaxed drop-shadow-md animate-[fade-in-up_0.4s_ease-out]">
            {current.desc}
          </p>
          
          {safeStep === steps.length - 1 && (
            <button 
              onClick={(e) => { 
                e.stopPropagation(); 
                onComplete(tutorialData); 
              }}
              className="w-full mt-5 py-3.5 bg-[#10B981] text-white font-bold text-sm rounded-xl shadow-[0_0_20px_rgba(16,185,129,0.4)] flex justify-center items-center active:scale-95 transition-transform animate-[fade-in-up_0.5s_ease-out] pointer-events-auto"
            >
              <CheckCircle2 size={18} className="mr-2" />
              攻克结单
            </button>
          )}
        </div>

        <div className="absolute bottom-3 w-full flex justify-center items-center space-x-2 pointer-events-none">
          {steps.map((_, idx) => (
            <div 
              key={idx} 
              className={`h-1.5 rounded-full transition-all duration-300 ease-out ${safeStep === idx ? 'w-6 bg-[#00E5FF] shadow-[0_0_10px_rgba(0,229,255,0.8)]' : 'w-1.5 bg-gray-500/50'}`}
            ></div>
          ))}
        </div>
      </div>
    </div>
  );
};

// --- 数据视图模块 ---
const DashboardView = ({ setSplashState, activeOrderCount }) => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifModal, setShowNotifModal] = useState(false); 

  return (
    <div className="p-6 h-full overflow-y-auto pb-[90px]" style={{ msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
      <div className="flex justify-between items-center mb-6 relative">
        <h2 className="text-2xl font-bold text-white">全区运维看板</h2>
        
        <div className="relative">
          <button 
            onClick={() => setShowUserMenu(!showUserMenu)} 
            className="relative w-10 h-10 rounded-full border border-gray-700 bg-gray-800 flex items-center justify-center hover:border-[#00E5FF] transition-colors"
          >
            <div className="absolute inset-0 rounded-full shadow-[0_0_12px_rgba(0,229,255,0.4)] animate-pulse"></div>
            <User size={18} className="text-gray-300 z-10 relative" />
          </button>

          {showUserMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowUserMenu(false)}></div>
              <div className="absolute right-0 top-14 w-48 bg-[#1C1F26]/95 backdrop-blur-2xl border border-gray-700 rounded-2xl shadow-2xl overflow-hidden py-2 z-50 animate-[fade-in-up_0.2s_ease-out]">
                <div className="px-4 py-3 border-b border-gray-800">
                  <p className="text-sm text-white font-bold tracking-wider">阳星宇</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">超级管理员</p>
                </div>
                <button 
                  onClick={() => {
                    setShowUserMenu(false);
                    setShowNotifModal(true);
                  }}
                  className="w-full text-left px-4 py-3 text-sm text-gray-300 hover:bg-gray-800 transition-colors"
                >
                  系统通知
                </button>
                <button 
                  onClick={() => {
                    setShowUserMenu(false);
                    setSplashState('login'); 
                  }} 
                  className="w-full text-left px-4 py-3 text-sm text-red-400 font-bold hover:bg-red-500/10 transition-colors border-t border-gray-800 mt-1"
                >
                  退出登录
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      
      {showNotifModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowNotifModal(false)}></div>
          <div className="relative w-64 bg-[#1C1F26] border border-gray-700 rounded-3xl shadow-2xl p-6 animate-[fade-in-up_0.2s_ease-out]">
            <button onClick={() => setShowNotifModal(false)} className="absolute top-4 right-4 p-1.5 text-gray-500 hover:text-white bg-gray-800 rounded-full transition-colors">
              <X size={14} />
            </button>
            <h3 className="text-base font-bold text-white mb-6">系统通知</h3>
            <div className="flex flex-col items-center justify-center py-6">
              <Bell size={40} className="text-gray-700 mb-3" />
              <p className="text-sm text-gray-500 font-medium tracking-widest">暂无新消息</p>
            </div>
          </div>
        </div>
      )}

      <div className={`${colors.surface} rounded-2xl p-5 mb-5 border border-gray-700`}>
        <p className="text-sm text-gray-400 font-medium mb-2">整体设备在线率</p>
        <div className="flex items-end space-x-3 mb-4">
          <h1 className={`text-5xl font-black ${colors.success}`}>96.8<span className="text-2xl">%</span></h1>
          <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded mb-1">↑ 1.2%</span>
        </div>
        
        <div className="relative w-full mb-2">
          <div className="w-full bg-[#0F1115] rounded-full h-2.5 overflow-hidden">
            <div className="bg-[#10B981] h-2.5 rounded-full relative" style={{ width: '96.8%' }}>
               <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-[light-sweep_2s_ease-in-out_infinite]"></div>
            </div>
          </div>
          <div className="absolute top-1/2 w-0.5 h-4 bg-white shadow-[0_0_5px_rgba(255,255,255,1)] z-10 rounded-full" style={{ left: '95%', transform: 'translate(-50%, -50%)' }}></div>
        </div>
        
        <div className="relative w-full h-4 text-[10px] text-gray-500">
          <span className="absolute left-0">0%</span>
          <span className="absolute text-[#00E5FF] font-medium" style={{ left: '95%', transform: 'translateX(-50%)' }}>目标 95%</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-5">
        <div className={`${colors.surface} rounded-2xl p-4 border border-gray-700`}>
          <div className="flex items-center text-gray-400 mb-2">
            <ClipboardList size={14} className="mr-1" />
            <span className="text-xs">实时待处理工单</span>
          </div>
          <p className="text-2xl font-bold text-white">{activeOrderCount} <span className="text-sm font-normal text-gray-500">单</span></p>
        </div>
        <div className={`${colors.surface} rounded-2xl p-4 border border-gray-700`}>
          <div className="flex items-center text-gray-400 mb-2">
            <Clock size={14} className="mr-1" />
            <span className="text-xs">平均修复时长</span>
          </div>
          <p className="text-2xl font-bold text-white">45 <span className="text-sm font-normal text-gray-500">分钟</span></p>
        </div>
      </div>

      <div className={`${colors.surface} rounded-2xl p-5 border border-gray-700`}>
        <h3 className="text-sm font-bold text-gray-200 mb-4">高频故障分布 (本月)</h3>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-300">通信模块离线</span>
              <span className="text-red-400">42%</span>
            </div>
            <div className="w-full bg-[#0F1115] rounded-full h-1.5 overflow-hidden">
              <div className="bg-red-500 h-1.5 rounded-full" style={{ width: '42%' }}></div>
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-300">枪头硬件损毁</span>
              <span className="text-yellow-400">28%</span>
            </div>
            <div className="w-full bg-[#0F1115] rounded-full h-1.5 overflow-hidden">
              <div className="bg-yellow-500 h-1.5 rounded-full" style={{ width: '28%' }}></div>
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-300">读卡器故障</span>
              <span className="text-[#00E5FF]">15%</span>
            </div>
            <div className="w-full bg-[#0F1115] rounded-full h-1.5 overflow-hidden">
              <div className="bg-[#00E5FF] h-1.5 rounded-full" style={{ width: '15%' }}></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// 底部导航栏
const BottomNav = ({ activeTab, setActiveTab }) => {
  const tabs = [
    { id: 'map', icon: MapIcon, label: '地图' },
    { id: 'orders', icon: ClipboardList, label: '工单' },
    { id: 'guide', icon: ScanFace, label: '检修指引' },
    { id: 'dash', icon: BarChart2, label: '数据' }
  ];

  return (
    <div className="w-full bg-[#1C1F26]/95 backdrop-blur-xl border-t border-gray-800 pb-5 pt-1.5 z-40 shadow-[0_-10px_30px_rgba(0,0,0,0.6)]">
      <div className="flex justify-around items-center h-14 px-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center w-14 h-14 rounded-2xl transition-all duration-300 ${
                isActive ? 'bg-[#00E5FF]/10 translate-y-[-2px]' : 'hover:bg-gray-800'
              }`}
            >
              <Icon size={isActive ? 22 : 20} className={`mb-1 transition-colors ${isActive ? 'text-[#00E5FF]' : 'text-gray-500'}`} />
              <span className={`text-[10px] font-medium transition-colors ${isActive ? 'text-[#00E5FF]' : 'text-gray-500'}`}>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ==========================================
// AI 智能诊断逻辑与弹窗
// ==========================================
const callGeminiAI = async (faultDesc) => {
  const apiKey = ""; 
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
  const prompt = `你是一位资深的新能源充电桩维修专家。当前设备终端报告故障：【${faultDesc}】。请直接、简练地提供以下排障指导（不要说废话，不要包含提示词里的标号）：\n\n一、潜在根本原因\n二、排查建议（1-2条即可）\n三、维修时所需备件或工具\n\n你可以使用换行符分隔这些点，遇到专业名词可以用 ** 加粗。`;

  const payload = {
    contents: [{ parts: [{ text: prompt }] }]
  };

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (data?.candidates?.[0]?.content?.parts?.[0]?.text) {
        return data.candidates[0].content.parts[0].text;
      }
    } catch (e) {
      await new Promise(r => setTimeout(r, 1000 * Math.pow(2, attempt)));
    }
  }
  return "抱歉，由于云端网络波动，智能诊断服务暂时不可用，请稍后再试。";
};

const AIDiagnosisModal = ({ faultDesc, onClose }) => {
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalysis = async () => {
      const text = await callGeminiAI(faultDesc);
      const formattedText = text.replace(/\*\*(.*?)\*\*/g, '<strong class="text-[#00E5FF]">$1</strong>');
      setResult(formattedText);
      setLoading(false);
    };
    fetchAnalysis();
  }, [faultDesc]);

  return (
    <div className="absolute inset-0 z-[70] flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
      <div className="relative bg-[#1C1F26]/95 backdrop-blur-2xl border-t border-[#00E5FF]/20 rounded-t-[40px] p-8 pt-10 pb-[80px] -mb-[20px] shadow-[0_-20px_60px_rgba(0,229,255,0.15)] animate-[fade-in-up_0.3s_ease-out]">
        <button onClick={onClose} className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white bg-gray-800 rounded-full transition-colors">
          <X size={16} />
        </button>
        
        <div className="flex items-center space-x-2 mb-6">
          <div className="bg-[#00E5FF]/20 p-2 rounded-xl border border-[#00E5FF]/40">
            <Sparkles size={20} className="text-[#00E5FF]" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">智维 AI 深度诊断</h2>
            <p className="text-[11px] text-[#00E5FF] font-medium tracking-wide">Powered by Gemini</p>
          </div>
        </div>
        
        <div className="bg-[#0F1115] border border-gray-700 rounded-2xl p-5 min-h-[160px] max-h-[300px] overflow-y-auto" style={{ msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full space-y-4 py-8">
              <Zap size={32} className="text-[#00E5FF] animate-pulse" />
              <p className="text-xs text-gray-400 tracking-widest animate-pulse">AI 正在解析设备故障图谱...</p>
            </div>
          ) : (
            <div className="text-sm text-gray-300 leading-loose whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: result }}></div>
          )}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 主应用入口
// ==========================================
export default function App() {
  const [activeTab, setActiveTab] = useState('map');
  const [splashState, setSplashState] = useState('init');
  const [targetLocation, setTargetLocation] = useState(null);
  
  const [guideMode, setGuideMode] = useState('scan'); 
  const [tutorialData, setTutorialData] = useState(null);
  const [aiTargetDesc, setAiTargetDesc] = useState(null);

  const [globalStations, setGlobalStations] = useState(INITIAL_STATIONS);
  const [globalOrders, setGlobalOrders] = useState(INITIAL_ORDERS);

  const [phone, setPhone] = useState('');
  const [vcode, setVcode] = useState('');
  const [loginError, setLoginError] = useState('');

  useEffect(() => {
    const t1 = setTimeout(() => setSplashState('splash'), 50); 
    return () => clearTimeout(t1); 
  }, []);

  const handleSplashInteraction = () => {
    if (splashState === 'splash') {
      setSplashState('transition');
      setTimeout(() => setSplashState('login'), 700);
    }
  };

  const startTutorial = (orderData) => {
    setTutorialData(orderData);
    setGuideMode('tutorial');
    setActiveTab('guide');
  };

  const handleCompleteOrder = (orderToComplete) => {
    if (!orderToComplete) return;

    setGlobalOrders(prev => prev.filter(o => o.id !== orderToComplete.id));

    setGlobalStations(prev => prev.map(st => {
      if (st.id === orderToComplete.stId) {
        return {
          ...st,
          markers: st.markers.map(mk => {
            if (mk.id === orderToComplete.mkId) {
              return { ...mk, status: 'success', label: '正常' };
            }
            return mk;
          })
        };
      }
      return st;
    }));

    setActiveTab('orders');
    setGuideMode('scan');
    setTutorialData(null);
  };

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    if (tabId === 'guide') {
      setGuideMode('scan');
      setTutorialData(null);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-900 p-4 font-sans selection:bg-[#00E5FF]/30">
      
      <style>{`
        @keyframes light-sweep { 0% { left: -100%; } 20% { left: 200%; } 100% { left: 200%; } }
        @keyframes fade-in-up { 0% { opacity: 0; transform: translateY(10px); } 100% { opacity: 1; transform: translateY(0); } }
        ::-webkit-scrollbar { display: none; }
      `}</style>

      <div className="w-[375px] h-[812px] bg-black rounded-[45px] shadow-2xl border-[8px] border-gray-800 relative overflow-hidden flex flex-col">
        <div className="absolute top-0 w-full h-7 flex justify-center z-[100] pointer-events-none">
          <div className="w-32 h-6 bg-gray-800 rounded-b-3xl"></div>
        </div>

        <div className={`flex-1 ${colors.bg} relative overflow-hidden flex flex-col`}>
          
          <StatusBar />
          
          <div className="flex-1 relative z-0">
            <div className={`absolute inset-0 ${activeTab === 'map' ? 'block' : 'hidden'}`}>
              <MapView stations={globalStations} setActiveTab={handleTabChange} targetLocation={targetLocation} setTargetLocation={setTargetLocation} onAIDiagnose={setAiTargetDesc} />
            </div>
            <div className={`absolute inset-0 ${activeTab === 'orders' ? 'block' : 'hidden'}`}>
              <OrdersView orders={globalOrders} setActiveTab={handleTabChange} setTargetLocation={setTargetLocation} startTutorial={startTutorial} onAIDiagnose={setAiTargetDesc} />
            </div>
            <div className={`absolute inset-0 ${activeTab === 'guide' ? 'block' : 'hidden'}`}>
              <GuideView viewMode={guideMode} tutorialData={tutorialData} setActiveTab={handleTabChange} startTutorial={startTutorial} activeTab={activeTab} orders={globalOrders} onComplete={handleCompleteOrder} />
            </div>
            <div className={`absolute inset-0 ${activeTab === 'dash' ? 'block' : 'hidden'}`}>
              <DashboardView setSplashState={setSplashState} activeOrderCount={globalOrders.length} />
            </div>
          </div>
          
          <div className={`absolute bottom-0 w-full z-40 transition-transform duration-700 ease-out ${splashState === 'app' ? 'translate-y-0' : 'translate-y-[150%]'}`}>
            <BottomNav activeTab={activeTab} setActiveTab={handleTabChange} />
          </div>

          {aiTargetDesc && (
            <AIDiagnosisModal faultDesc={aiTargetDesc} onClose={() => setAiTargetDesc(null)} />
          )}

          <div className={`absolute inset-0 z-[45] pointer-events-none`}>
            <div className={`absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-700 ${splashState === 'login' ? 'opacity-100 pointer-events-auto' : 'opacity-0'}`} />
            
            <div className={`absolute bottom-0 left-0 right-0 bg-[#1C1F26]/95 backdrop-blur-2xl border-t border-gray-800 rounded-t-[40px] p-8 pt-10 pb-[60px] -mb-[20px] transition-transform duration-700 pointer-events-auto ${splashState === 'login' ? 'translate-y-0' : 'translate-y-[120%]'}`} style={{ transitionTimingFunction: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }}>
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-white mb-2">安全验证</h2>
                <p className="text-sm text-gray-400">请验证身份以接入智维终端网络</p>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-xs text-gray-400 mb-2 block font-medium">手机号</label>
                  <div className="relative">
                    <User size={18} className="absolute left-4 top-3.5 text-gray-500" />
                    <input 
                      type="tel" 
                      placeholder="请输入管理员手机号" 
                      value={phone}
                      onChange={(e) => { setPhone(e.target.value); setLoginError(''); }}
                      className="w-full bg-[#0F1115] border border-gray-700 rounded-xl pl-11 pr-4 py-3.5 text-sm text-white focus:outline-none focus:border-[#00E5FF] transition-colors" 
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-2 block font-medium">验证码</label>
                  <div className="flex space-x-3">
                    <input 
                      type="text" 
                      placeholder="6位验证码" 
                      value={vcode}
                      onChange={(e) => setVcode(e.target.value)}
                      className="flex-1 bg-[#0F1115] border border-gray-700 rounded-xl px-4 py-3.5 text-sm tracking-widest text-white focus:outline-none focus:border-[#00E5FF] transition-colors" 
                    />
                    <button className="bg-gray-800 text-[#00E5FF] px-5 py-3.5 rounded-xl text-sm font-bold hover:bg-gray-700 transition-colors whitespace-nowrap border border-gray-700">获取</button>
                  </div>
                </div>
                
                {loginError && <p className="text-red-400 text-xs mt-2 text-center">{loginError}</p>}

                <button 
                  onClick={() => {
                    if (phone === '111') {
                      setSplashState('app');
                      setLoginError('');
                    } else {
                      setLoginError('账号不存在或无权限 (提示: 测试账号为 111)');
                    }
                  }} 
                  className="w-full py-4 mt-6 rounded-xl bg-[#1664FF] text-white font-bold text-base shadow-[0_0_20px_rgba(22,100,255,0.4)] hover:brightness-110 transition-all active:scale-95"
                >
                  接入网络
                </button>
              </div>
            </div>
          </div>

          <div 
            className={`absolute inset-0 z-[50] bg-[#F7F8FA] transition-opacity duration-700 ease-in-out ${(splashState === 'init' || splashState === 'splash') ? 'opacity-100 cursor-pointer' : 'opacity-0 pointer-events-none'}`}
            onClick={handleSplashInteraction}
          >
            <div className={`absolute w-full text-center transition-opacity duration-300 delay-100 ${splashState === 'splash' ? 'opacity-100' : 'opacity-0'}`} style={{ top: 'calc(40% + 60px)' }}>
              <h1 className="text-[#1D2129] text-[28px] font-bold tracking-wide" style={{ fontFamily: 'PingFang SC, sans-serif' }}>桩联智维</h1>
              <p className="text-[#86909C] text-[14px] mt-1.5 tracking-[2px]">让每次运维更精准</p>
            </div>

            <div className={`absolute bottom-16 w-full text-center transition-opacity duration-300 ${splashState === 'splash' ? 'opacity-100' : 'opacity-0'}`}>
              <p className="text-[#1664FF] text-[12px] tracking-widest font-medium animate-pulse">点击屏幕任意区域进入系统</p>
            </div>
          </div>

          <div
            className="absolute z-[60] rounded-[20px] flex items-center justify-center overflow-hidden pointer-events-none"
            style={{
              width: '80px', height: '80px',
              background: 'linear-gradient(135deg, #00E5FF 0%, #1664FF 100%)',
              boxShadow: (splashState === 'init' || splashState === 'splash') ? '0 15px 40px rgba(0, 229, 255, 0.4)' : 'none',
              top: (splashState === 'init' || splashState === 'splash') ? 'calc(40% - 40px)' : '44px',
              left: (splashState === 'init' || splashState === 'splash') ? 'calc(50% - 40px)' : '20px',
              transform: splashState === 'init' ? 'scale(0.95)' : (splashState === 'splash' ? 'scale(1)' : 'scale(0.4)'),
              opacity: (splashState === 'init' || splashState === 'app') ? 0 : 1,
              transformOrigin: 'top left',
              transition: splashState === 'init' ? 'none' : 'all 0.8s cubic-bezier(0.2, 0.8, 0.2, 1)',
            }}
          >
            <Zap size={40} className="text-white drop-shadow-md" />
            <div className={`absolute top-0 bottom-0 w-8 bg-white/30 skew-x-[30deg] transition-opacity duration-300 ${splashState === 'splash' ? 'opacity-100 animate-[light-sweep_1.5s_ease-in-out_infinite]' : 'opacity-0'}`} style={{ left: '-100%' }} />
          </div>

        </div>
      </div>
    </div>
  );
}