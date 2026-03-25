import { useState, useRef, useCallback, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import {
  Upload, Camera, CheckCircle2, AlertTriangle, X, Layers,
  Eye, Box, ShieldCheck, RefreshCw, Package, TrendingDown, Wifi, WifiOff,
  Zap, Clock
} from 'lucide-react';
import { shelfScans, shelfComplianceByZone } from '../data/mockData';

// ============================================================
// API Configuration
// ============================================================
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// ============================================================
// Simulated detection configs per sample image (fallback)
// ============================================================
const sampleImages = [
  { id: 'beverages', src: '/samples/shelf_beverages.png', label: 'Beverages Aisle', aisle: 'Aisle 1 — Beverages' },
  { id: 'snacks', src: '/samples/shelf_snacks.png', label: 'Snacks Aisle', aisle: 'Aisle 2 — Snacks & Chips' },
  { id: 'dairy', src: '/samples/shelf_dairy.png', label: 'Dairy Section', aisle: 'Aisle 3 — Dairy & Eggs' },
];

const simulatedDetections = {
  beverages: [
    { label: 'Cola 500ml', count: 8, confidence: 0.96, status: 'stocked' },
    { label: 'Orange Juice 1L', count: 6, confidence: 0.93, status: 'stocked' },
    { label: 'Mineral Water 1.5L', count: 12, confidence: 0.91, status: 'stocked' },
    { label: 'EMPTY SLOT', count: 0, confidence: 0.97, status: 'gap' },
    { label: 'Energy Drink 250ml', count: 3, confidence: 0.89, status: 'low' },
    { label: 'Green Tea 500ml', count: 7, confidence: 0.94, status: 'stocked' },
    { label: 'EMPTY SLOT', count: 0, confidence: 0.95, status: 'gap' },
    { label: 'Sparkling Water 750ml', count: 9, confidence: 0.90, status: 'stocked' },
    { label: 'Mango Nectar 1L', count: 5, confidence: 0.88, status: 'stocked' },
    { label: 'Iced Coffee 330ml', count: 2, confidence: 0.92, status: 'low' },
    { label: 'EMPTY SLOT', count: 0, confidence: 0.93, status: 'gap' },
    { label: 'Lemonade 500ml', count: 10, confidence: 0.87, status: 'stocked' },
  ],
  snacks: [
    { label: 'Potato Chips 150g', count: 11, confidence: 0.95, status: 'stocked' },
    { label: 'Tortilla Chips 200g', count: 7, confidence: 0.92, status: 'stocked' },
    { label: 'Pretzels 250g', count: 4, confidence: 0.90, status: 'stocked' },
    { label: 'Mixed Nuts 300g', count: 2, confidence: 0.94, status: 'low' },
    { label: 'EMPTY SLOT', count: 0, confidence: 0.96, status: 'gap' },
    { label: 'Popcorn Butter 100g', count: 9, confidence: 0.88, status: 'stocked' },
    { label: 'Rice Crackers 120g', count: 6, confidence: 0.91, status: 'stocked' },
    { label: 'Trail Mix 350g', count: 1, confidence: 0.93, status: 'low' },
    { label: 'Granola Bar 6pk', count: 8, confidence: 0.87, status: 'stocked' },
    { label: 'EMPTY SLOT', count: 0, confidence: 0.95, status: 'gap' },
    { label: 'Cheese Puffs 200g', count: 5, confidence: 0.89, status: 'stocked' },
  ],
  dairy: [
    { label: 'Whole Milk 1L', count: 6, confidence: 0.94, status: 'stocked' },
    { label: 'Greek Yogurt 500g', count: 3, confidence: 0.91, status: 'low' },
    { label: 'Cheddar Cheese 200g', count: 8, confidence: 0.93, status: 'stocked' },
    { label: 'EMPTY SLOT', count: 0, confidence: 0.97, status: 'gap' },
    { label: 'Butter 250g', count: 5, confidence: 0.88, status: 'stocked' },
    { label: 'Cream Cheese 150g', count: 2, confidence: 0.90, status: 'low' },
    { label: 'Mozzarella 300g', count: 7, confidence: 0.92, status: 'stocked' },
    { label: 'EMPTY SLOT', count: 0, confidence: 0.96, status: 'gap' },
    { label: 'Skimmed Milk 1L', count: 4, confidence: 0.87, status: 'stocked' },
    { label: 'Cottage Cheese 200g', count: 9, confidence: 0.89, status: 'stocked' },
  ],
};

/**
 * Generate simulated bounding boxes for fallback mode
 */
const generateSimulatedBoxes = (items, imgWidth, imgHeight) => {
  const cols = Math.min(4, items.length);
  const rows = Math.ceil(items.length / cols);
  const cellW = (imgWidth - 40) / cols;
  const cellH = (imgHeight - 40) / rows;
  const pad = 6;
  return items.map((item, i) => ({
    ...item,
    bbox: [20 + (i % cols) * cellW + pad, 20 + Math.floor(i / cols) * cellH + pad, cellW - pad * 2, cellH - pad * 2],
  }));
};

/**
 * Transform API response detections to our internal format
 * API returns bbox as [x1, y1, x2, y2], we use [x, y, w, h]
 */
const transformAPIDetections = (apiDetections) => {
  return apiDetections.map(det => {
    const [x1, y1, x2, y2] = det.bbox;
    return {
      label: det.label === 'object' ? 'Retail Item' : det.label,
      confidence: det.confidence,
      bbox: [x1, y1, x2 - x1, y2 - y1], // Convert to [x, y, w, h]
      count: 1, // Each API detection is a single item
      status: 'stocked', // Real model detects objects — all are "stocked"
    };
  });
};

// ============================================================
// Helpers
// ============================================================
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: 'rgba(17,24,39,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '10px 14px', fontSize: '0.8rem' }}>
        <p style={{ color: '#94a3b8', marginBottom: '4px' }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color, fontWeight: 600 }}>{p.name}: {p.value}</p>
        ))}
      </div>
    );
  }
  return null;
};

const PIE_COLORS = ['#10b981', '#ef4444', '#f59e0b'];

// ============================================================
// MAIN COMPONENT
// ============================================================
export default function ShelfAnalysis() {
  const [uploadedImage, setUploadedImage] = useState(null);
  const [imageFile, setImageFile] = useState(null); // actual File object for API
  const [imageSource, setImageSource] = useState(null);
  const [selectedSample, setSelectedSample] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [detections, setDetections] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [selectedDetection, setSelectedDetection] = useState(null);
  const [showOverlay, setShowOverlay] = useState(true);
  const [apiMode, setApiMode] = useState('checking'); // 'live' | 'simulation' | 'checking'
  const [inferenceTime, setInferenceTime] = useState(null);
  const [scanId, setScanId] = useState(null);
  const fileInputRef = useRef(null);
  const canvasRef = useRef(null);
  const imgRef = useRef(null);

  // Check API availability on mount
  useEffect(() => {
    const checkAPI = async () => {
      try {
        const res = await fetch(`${API_URL}/health`, { signal: AbortSignal.timeout(3000) });
        if (res.ok) {
          const data = await res.json();
          setApiMode(data.model_loaded ? 'live' : 'simulation');
        } else {
          setApiMode('simulation');
        }
      } catch {
        setApiMode('simulation');
      }
    };
    checkAPI();
  }, []);

  // ============================================================
  // Run REAL detection via API
  // ============================================================
  const runAPIDetection = useCallback(async (file) => {
    setAnalyzing(true);
    setAnalysisComplete(false);
    setAnalysisProgress(0);
    setDetections([]);
    setSelectedDetection(null);

    // Progress simulation during API call
    const progressInterval = setInterval(() => {
      setAnalysisProgress(prev => {
        if (prev < 20) { setProgressLabel('Uploading image to server...'); return prev + 4; }
        if (prev < 50) { setProgressLabel('Running YOLOv5 inference...'); return prev + 2; }
        if (prev < 80) { setProgressLabel('Processing detections...'); return prev + 1; }
        return prev;
      });
    }, 150);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${API_URL}/detect`, {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);

      if (!res.ok) {
        throw new Error(`API error: ${res.status}`);
      }

      const data = await res.json();
      setAnalysisProgress(100);
      setProgressLabel('Detection complete!');
      setInferenceTime(data.inference_time_ms);
      setScanId(data.scan_id);

      // Transform API detections to our format
      const dets = transformAPIDetections(data.detections);
      setTimeout(() => {
        setDetections(dets);
        setAnalyzing(false);
        setAnalysisComplete(true);
      }, 300);

    } catch (err) {
      clearInterval(progressInterval);
      console.warn('API detection failed, falling back to simulation:', err.message);
      setApiMode('simulation');
      runSimulatedDetection(null);
    }
  }, []);

  // ============================================================
  // Run SIMULATED detection (fallback)
  // ============================================================
  const runSimulatedDetection = useCallback((sampleId) => {
    setAnalyzing(true);
    setAnalysisComplete(false);
    setAnalysisProgress(0);
    setDetections([]);
    setSelectedDetection(null);
    setInferenceTime(null);

    const steps = [
      { progress: 12, label: 'Loading model weights...', delay: 300 },
      { progress: 28, label: 'Preprocessing image...', delay: 500 },
      { progress: 45, label: 'Running YOLOv5 inference...', delay: 400 },
      { progress: 62, label: 'Detecting objects & products...', delay: 350 },
      { progress: 78, label: 'Classifying shelf gaps...', delay: 300 },
      { progress: 91, label: 'Post-processing NMS...', delay: 250 },
      { progress: 100, label: 'Finalizing results...', delay: 200 },
    ];

    let i = 0;
    const tick = () => {
      if (i < steps.length) {
        setAnalysisProgress(steps[i].progress);
        setProgressLabel(steps[i].label);
        i++;
        setTimeout(tick, steps[i - 1].delay);
      } else {
        const w = imgRef.current?.naturalWidth || 640;
        const h = imgRef.current?.naturalHeight || 480;
        const items = simulatedDetections[sampleId] || simulatedDetections.beverages;
        const dets = generateSimulatedBoxes(items, w, h);
        setScanId(`SCAN-${Math.floor(1000 + Math.random() * 9000)}`);
        setInferenceTime(Math.round(120 + Math.random() * 200));
        setDetections(dets);
        setAnalyzing(false);
        setAnalysisComplete(true);
      }
    };
    setTimeout(tick, 400);
  }, []);

  // Handle sample image click
  const handleSampleClick = async (sample) => {
    setSelectedSample(sample);
    setImageSource('sample');
    setUploadedImage(sample.src);

    // For API mode, fetch the sample image as a File
    if (apiMode === 'live') {
      try {
        const res = await fetch(sample.src);
        const blob = await res.blob();
        const file = new File([blob], `${sample.id}.png`, { type: 'image/png' });
        setImageFile(file);
      } catch {
        setImageFile(null);
      }
    }
  };

  // Handle file upload/drop
  const handleFileDrop = useCallback((files) => {
    if (files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setUploadedImage(e.target.result);
          setImageSource('upload');
          setSelectedSample(null);
          setAnalysisComplete(false);
          setDetections([]);
          setImageFile(file);
        };
        reader.readAsDataURL(file);
      }
    }
  }, []);

  // Trigger analysis when image loads
  const handleImageLoad = useCallback(() => {
    if (!uploadedImage || analysisComplete || analyzing) return;

    if (apiMode === 'live' && imageFile) {
      runAPIDetection(imageFile);
    } else {
      runSimulatedDetection(selectedSample?.id);
    }
  }, [uploadedImage, analysisComplete, analyzing, apiMode, imageFile, selectedSample, runAPIDetection, runSimulatedDetection]);

  // Draw detection overlay on canvas
  useEffect(() => {
    if (!analysisComplete || !canvasRef.current || !imgRef.current || !showOverlay) return;
    const canvas = canvasRef.current;
    const img = imgRef.current;
    const ctx = canvas.getContext('2d');

    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    detections.forEach((det, idx) => {
      const [x, y, w, h] = det.bbox;
      const isGap = det.status === 'gap';
      const isLow = det.status === 'low';
      const isSelected = selectedDetection === idx;

      const color = isGap ? '#ef4444' : isLow ? '#f59e0b' : '#10b981';

      // Fill
      ctx.fillStyle = isSelected
        ? (isGap ? 'rgba(239,68,68,0.22)' : isLow ? 'rgba(245,158,11,0.22)' : 'rgba(16,185,129,0.18)')
        : (isGap ? 'rgba(239,68,68,0.10)' : isLow ? 'rgba(245,158,11,0.10)' : 'rgba(16,185,129,0.06)');
      ctx.fillRect(x, y, w, h);

      // Border
      ctx.strokeStyle = color;
      ctx.lineWidth = isSelected ? 3.5 : 2;
      ctx.setLineDash(isGap ? [8, 4] : []);
      ctx.strokeRect(x, y, w, h);
      ctx.setLineDash([]);

      // Label pill
      const labelText = det.count > 1 ? `${det.label} (${det.count})` : det.label;
      const fontSize = Math.max(11, Math.min(14, w / 10));
      ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
      const textMetrics = ctx.measureText(labelText);
      const pillW = textMetrics.width + 16;
      const pillH = 22;

      // Draw pill background
      ctx.fillStyle = color;
      const r = 4;
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.lineTo(x + pillW - r, y);
      ctx.quadraticCurveTo(x + pillW, y, x + pillW, y + r);
      ctx.lineTo(x + pillW, y + pillH - r);
      ctx.quadraticCurveTo(x + pillW, y + pillH, x + pillW - r, y + pillH);
      ctx.lineTo(x + r, y + pillH);
      ctx.quadraticCurveTo(x, y + pillH, x, y + pillH - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      ctx.fill();

      // Label text
      ctx.fillStyle = '#ffffff';
      ctx.fillText(labelText, x + 8, y + 15);

      // Confidence badge at bottom-right
      const confText = `${(det.confidence * 100).toFixed(0)}%`;
      ctx.font = `500 ${Math.max(10, Math.min(12, w / 12))}px Inter, system-ui, sans-serif`;
      const confW = ctx.measureText(confText).width + 10;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x + w - confW - 4, y + h - 20, confW, 16);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillText(confText, x + w - confW + 1, y + h - 8);

      if (isGap) {
        ctx.strokeStyle = 'rgba(239,68,68,0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 10, y + pillH + 10);
        ctx.lineTo(x + w - 10, y + h - 10);
        ctx.moveTo(x + w - 10, y + pillH + 10);
        ctx.lineTo(x + 10, y + h - 10);
        ctx.stroke();
      }
    });
  }, [detections, analysisComplete, selectedDetection, showOverlay]);

  // ============================================================
  // Computed stats
  // ============================================================
  const totalProducts = detections.filter(d => d.status !== 'gap').reduce((s, d) => s + d.count, 0);
  const totalGaps = detections.filter(d => d.status === 'gap');
  const totalLow = detections.filter(d => d.status === 'low');
  const totalStocked = detections.filter(d => d.status === 'stocked');
  const avgConfidence = detections.length > 0
    ? (detections.reduce((s, d) => s + d.confidence, 0) / detections.length * 100).toFixed(1) : 0;
  const complianceScore = detections.length > 0
    ? Math.round((totalStocked.length / detections.length) * 100) : 0;

  const pieSummary = [
    { name: 'Stocked', value: totalStocked.length },
    { name: 'Empty', value: totalGaps.length },
    { name: 'Low', value: totalLow.length },
  ];

  const handleReset = () => {
    setUploadedImage(null); setImageFile(null); setImageSource(null);
    setSelectedSample(null); setAnalysisComplete(false); setDetections([]);
    setAnalyzing(false); setSelectedDetection(null);
    setInferenceTime(null); setScanId(null);
  };

  const handleDragOver = (e) => { e.preventDefault(); setDragging(true); };
  const handleDragLeave = () => setDragging(false);
  const handleDrop = (e) => { e.preventDefault(); setDragging(false); handleFileDrop(e.dataTransfer.files); };

  const complianceData = shelfComplianceByZone.slice(0, 8).map(z => ({
    zone: z.name, score: z.score, gaps: z.gaps
  }));

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Shelf Analysis</h2>
          <p>AI-powered shelf scanning · YOLOv5 object detection · Real-time gap identification</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {/* API status badge */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.35rem',
            padding: '0.3rem 0.7rem', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 600,
            background: apiMode === 'live' ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)',
            color: apiMode === 'live' ? '#34d399' : '#fbbf24',
            border: `1px solid ${apiMode === 'live' ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)'}`,
          }}>
            {apiMode === 'live' ? <Wifi size={12} /> : apiMode === 'checking' ? <Clock size={12} /> : <WifiOff size={12} />}
            {apiMode === 'live' ? 'Live Model' : apiMode === 'checking' ? 'Connecting...' : 'Simulation Mode'}
          </div>
          {analysisComplete && (
            <button className="btn btn-outline" onClick={handleReset}>
              <RefreshCw size={16} /> New Scan
            </button>
          )}
          <button className="btn btn-primary" onClick={() => fileInputRef.current?.click()}>
            <Camera size={18} /> Upload Photo
          </button>
          <input
            ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }}
            onChange={(e) => handleFileDrop(e.target.files)}
          />
        </div>
      </div>

      {/* ============================================================ */}
      {/* SAMPLE IMAGES — show when no image is selected */}
      {/* ============================================================ */}
      {!uploadedImage && (
        <div className="glass-card animate-in" style={{ marginBottom: '1.5rem' }}>
          <div className="section-title">
            <div>
              <h3>Quick Start — Select a Sample Shelf Image</h3>
              <span className="subtitle">Click a sample below or upload your own photo from your phone</span>
            </div>
          </div>

          <div className="grid-3" style={{ marginBottom: '1rem' }}>
            {sampleImages.map(sample => (
              <div
                key={sample.id}
                onClick={() => handleSampleClick(sample)}
                style={{
                  borderRadius: '12px', overflow: 'hidden', cursor: 'pointer',
                  border: '2px solid var(--border-color)', transition: 'all 200ms ease',
                  position: 'relative',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--color-primary)';
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.boxShadow = '0 8px 30px rgba(99,102,241,0.2)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <img src={sample.src} alt={sample.label}
                  style={{ width: '100%', height: 180, objectFit: 'cover', display: 'block' }} />
                <div style={{
                  position: 'absolute', bottom: 0, left: 0, right: 0,
                  background: 'linear-gradient(transparent, rgba(0,0,0,0.85))',
                  padding: '2rem 1rem 0.75rem',
                }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{sample.label}</div>
                  <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.6)' }}>{sample.aisle}</div>
                </div>
                <div style={{
                  position: 'absolute', top: 8, right: 8,
                  background: 'rgba(99,102,241,0.9)', color: 'white',
                  padding: '0.2rem 0.6rem', borderRadius: '20px',
                  fontSize: '0.68rem', fontWeight: 600,
                }}>
                  {apiMode === 'live' ? '🔥 Live Detect' : 'Click to Analyze'}
                </div>
              </div>
            ))}
          </div>

          <div
            className={`upload-zone ${dragging ? 'dragging' : ''}`}
            onDragOver={handleDragOver} onDragLeave={handleDragLeave}
            onDrop={handleDrop} onClick={() => fileInputRef.current?.click()}
            style={{ padding: '2rem' }}
          >
            <div className="upload-zone-icon"><Upload size={28} /></div>
            <h4>Or drop your own shelf photo here</h4>
            <p>JPG, PNG up to 10MB · {apiMode === 'live' ? 'Real YOLOv5 model will analyze your image' : 'Images will be analyzed with simulated detection'}</p>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* IMAGE + DETECTION OVERLAY */}
      {/* ============================================================ */}
      {uploadedImage && (
        <>
          {/* Analysis Progress Bar */}
          {analyzing && (
            <div className="glass-card-glow animate-in" style={{ marginBottom: '1rem', padding: '1rem 1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                <div style={{
                  width: 32, height: 32, border: '3px solid rgba(99,102,241,0.3)',
                  borderTopColor: '#6366f1', borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite', flexShrink: 0,
                }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                    {apiMode === 'live' ? 'Running Real YOLOv5 Detection...' : 'Running Simulated YOLOv5 Detection...'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {progressLabel}
                  </div>
                </div>
                <span style={{ fontWeight: 700, color: 'var(--color-primary-light)' }}>
                  {analysisProgress}%
                </span>
              </div>
              <div className="progress-bar-track">
                <div className="progress-bar-fill primary"
                  style={{ width: `${analysisProgress}%`, transition: 'width 300ms ease' }} />
              </div>
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
          )}

          <div className="grid-2-1" style={{ marginBottom: '1.5rem' }}>
            {/* Image Viewer with Canvas Overlay */}
            <div className="glass-card animate-in" style={{ padding: '1rem' }}>
              <div className="section-title" style={{ marginBottom: '0.75rem' }}>
                <div>
                  <h3>{selectedSample?.aisle || 'Uploaded Image'}</h3>
                  <span className="subtitle">
                    {analysisComplete
                      ? `${detections.length} regions detected · ${avgConfidence}% avg confidence`
                      : analyzing ? 'Analyzing...' : 'Loading...'}
                    {inferenceTime && analysisComplete && ` · ${inferenceTime}ms inference`}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {analysisComplete && (
                    <button className={`btn btn-sm ${showOverlay ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setShowOverlay(!showOverlay)}>
                      <Layers size={14} /> {showOverlay ? 'Hide Boxes' : 'Show Boxes'}
                    </button>
                  )}
                  <button className="btn btn-ghost btn-sm" onClick={handleReset}><X size={16} /></button>
                </div>
              </div>

              <div style={{
                position: 'relative', borderRadius: '10px', overflow: 'hidden',
                border: '1px solid var(--border-color)', background: '#0d1117',
              }}>
                <img ref={imgRef} src={uploadedImage} alt="Shelf scan"
                  onLoad={handleImageLoad}
                  style={{ width: '100%', height: 'auto', display: 'block' }} />
                {showOverlay && analysisComplete && (
                  <canvas ref={canvasRef} style={{
                    position: 'absolute', top: 0, left: 0,
                    width: '100%', height: '100%', pointerEvents: 'none',
                  }} />
                )}

                {analysisComplete && (
                  <div style={{
                    position: 'absolute', bottom: 0, left: 0, right: 0,
                    background: 'linear-gradient(transparent, rgba(0,0,0,0.75))',
                    padding: '2rem 1rem 0.75rem',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
                  }}>
                    <div>
                      <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.5)' }}>SCAN ID</div>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{scanId}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
                      {inferenceTime && (
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.5)' }}>INFERENCE</div>
                          <div style={{ fontWeight: 600, fontSize: '0.85rem', color: '#a78bfa' }}>
                            {inferenceTime}ms
                          </div>
                        </div>
                      )}
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.5)' }}>
                          {apiMode === 'live' ? 'ITEMS FOUND' : 'COMPLIANCE'}
                        </div>
                        <div style={{
                          fontWeight: 800, fontSize: '1.1rem',
                          color: apiMode === 'live' ? '#34d399' :
                            complianceScore >= 80 ? '#34d399' : complianceScore >= 60 ? '#fbbf24' : '#f87171',
                        }}>
                          {apiMode === 'live' ? detections.length : `${complianceScore}%`}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Detection Stats Panel */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {analysisComplete && (
                <>
                  <div className="glass-card animate-in" style={{ padding: '1rem' }}>
                    <div className="section-title" style={{ marginBottom: '0.75rem' }}>
                      <h3>Detection Summary</h3>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1rem' }}>
                      {[
                        { label: apiMode === 'live' ? 'Items Detected' : 'Products Found', value: apiMode === 'live' ? detections.length : totalProducts, icon: Box, color: 'success' },
                        { label: 'Empty Slots', value: totalGaps.length, icon: AlertTriangle, color: 'danger' },
                        { label: 'Low Stock', value: totalLow.length, icon: TrendingDown, color: 'warning' },
                        { label: 'Avg Confidence', value: `${avgConfidence}%`, icon: ShieldCheck, color: 'primary' },
                      ].map(stat => {
                        const Icon = stat.icon;
                        return (
                          <div key={stat.label} style={{
                            padding: '0.65rem', borderRadius: '10px',
                            background: 'var(--bg-glass)', border: '1px solid var(--border-color)',
                            display: 'flex', alignItems: 'center', gap: '0.6rem',
                          }}>
                            <div className={`kpi-icon ${stat.color}`} style={{ width: 36, height: 36 }}>
                              <Icon size={18} />
                            </div>
                            <div>
                              <div style={{ fontSize: '1.15rem', fontWeight: 700, lineHeight: 1.1 }}>{stat.value}</div>
                              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                {stat.label}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Pie Chart */}
                    <div style={{ height: 130, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={pieSummary} dataKey="value" nameKey="name" cx="50%" cy="50%"
                            innerRadius={35} outerRadius={55} paddingAngle={4}>
                            {pieSummary.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                          </Pie>
                          <Tooltip contentStyle={{
                            background: 'rgba(17,24,39,0.95)', border: '1px solid rgba(255,255,255,0.1)',
                            borderRadius: '8px', fontSize: '0.8rem',
                          }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '0.25rem' }}>
                      {pieSummary.map((p, i) => (
                        <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                          <div style={{ width: 8, height: 8, borderRadius: '50%', background: PIE_COLORS[i] }} /> {p.name} ({p.value})
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Compliance Gauge */}
                  <div className="glass-card animate-in" style={{ padding: '1rem' }}>
                    <div className="section-title" style={{ marginBottom: '0.5rem' }}>
                      <h3>{apiMode === 'live' ? 'Model Performance' : 'Shelf Compliance'}</h3>
                    </div>
                    <div className="gauge-wrapper">
                      <div className="gauge-value" style={{
                        color: apiMode === 'live' ? 'var(--color-primary-light)' :
                          complianceScore >= 80 ? 'var(--color-success-light)' :
                          complianceScore >= 60 ? 'var(--color-warning-light)' : 'var(--color-danger-light)',
                      }}>
                        {apiMode === 'live' ? `${avgConfidence}%` : `${complianceScore}%`}
                      </div>
                      <div className="gauge-label">
                        {apiMode === 'live'
                          ? `${detections.length} items detected in ${inferenceTime}ms`
                          : complianceScore >= 80 ? 'Good — Minor gaps detected'
                          : complianceScore >= 60 ? 'Attention — Multiple issues found'
                          : 'Critical — Immediate restocking needed'}
                      </div>
                    </div>
                    <div className="progress-bar-track" style={{ marginTop: '0.5rem' }}>
                      <div className={`progress-bar-fill ${
                        apiMode === 'live' ? 'primary' :
                        complianceScore >= 80 ? 'success' : complianceScore >= 60 ? 'warning' : 'danger'
                      }`} style={{ width: apiMode === 'live' ? `${avgConfidence}%` : `${complianceScore}%` }} />
                    </div>
                  </div>
                </>
              )}

              {analyzing && (
                <div className="glass-card animate-in" style={{ padding: '2rem', textAlign: 'center' }}>
                  <Eye size={40} style={{ color: 'var(--color-primary-light)', marginBottom: '0.75rem', opacity: 0.6 }} />
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    {apiMode === 'live' ? 'Processing with real YOLOv5 model...' : 'Analyzing shelf image...'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* ============================================================ */}
          {/* DETECTION RESULTS TABLE */}
          {/* ============================================================ */}
          {analysisComplete && (
            <div className="glass-card animate-in" style={{ marginBottom: '1.5rem' }}>
              <div className="section-title">
                <div>
                  <h3>Detected Items</h3>
                  <span className="subtitle">Click a row to highlight on image · {apiMode === 'live' ? 'Real model output' : 'Simulated results'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {apiMode === 'live' && (
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: '0.3rem',
                      padding: '0.2rem 0.5rem', borderRadius: '12px', fontSize: '0.68rem',
                      background: 'rgba(16,185,129,0.1)', color: '#34d399', fontWeight: 600,
                    }}>
                      <Zap size={10} /> Live
                    </div>
                  )}
                  <span className="badge ok">{detections.length} regions</span>
                </div>
              </div>
              <div className="data-table-container" style={{ maxHeight: 320, overflowY: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Product / Region</th>
                      <th>Count</th>
                      <th>Confidence</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detections.map((det, idx) => (
                      <tr key={idx}
                        onClick={() => setSelectedDetection(selectedDetection === idx ? null : idx)}
                        style={{
                          cursor: 'pointer',
                          background: selectedDetection === idx ? 'rgba(99,102,241,0.08)' : undefined,
                        }}>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{idx + 1}</td>
                        <td>
                          <div style={{ fontWeight: 500 }}>{det.label}</div>
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                            [{det.bbox.map(v => Math.round(v)).join(', ')}]
                          </div>
                        </td>
                        <td>
                          {det.status === 'gap' ? (
                            <span style={{ color: 'var(--color-danger)', fontWeight: 600 }}>—</span>
                          ) : (
                            <span style={{ fontWeight: 600, color: det.count <= 2 ? 'var(--color-warning)' : 'var(--text-primary)' }}>
                              {det.count}
                            </span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div className="progress-bar-track" style={{ width: 50 }}>
                              <div className={`progress-bar-fill ${det.confidence >= 0.9 ? 'success' : det.confidence >= 0.85 ? 'primary' : 'warning'}`}
                                style={{ width: `${det.confidence * 100}%` }} />
                            </div>
                            <span style={{ fontSize: '0.78rem' }}>{(det.confidence * 100).toFixed(1)}%</span>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${det.status === 'gap' ? 'critical' : det.status === 'low' ? 'warning' : 'ok'}`}>
                            <span className="badge-dot" /> {det.status === 'gap' ? 'Empty' : det.status === 'low' ? 'Low Stock' : 'OK'}
                          </span>
                        </td>
                        <td>
                          {det.status !== 'stocked' && (
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--color-primary-light)' }}>
                              <Package size={14} /> Restock
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {(totalGaps.length + totalLow.length) > 0 && (
                <div style={{
                  marginTop: '1rem', padding: '0.85rem 1rem', borderRadius: '10px',
                  background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)',
                  display: 'flex', alignItems: 'center', gap: '0.75rem',
                }}>
                  <AlertTriangle size={20} style={{ color: 'var(--color-danger-light)', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>Restocking Recommended</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {totalGaps.length} empty slot{totalGaps.length !== 1 ? 's' : ''} and {totalLow.length} low-stock
                      area{totalLow.length !== 1 ? 's' : ''} detected. Estimated {totalGaps.length * 12 + totalLow.length * 6} units needed.
                    </div>
                  </div>
                  <button className="btn btn-primary btn-sm" style={{ flexShrink: 0 }}>Generate Order</button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ============================================================ */}
      {/* ZONE COMPLIANCE + SCAN HISTORY */}
      {/* ============================================================ */}
      <div className="grid-2">
        <div className="glass-card animate-in">
          <div className="section-title">
            <div><h3>Store Zone Compliance</h3><span className="subtitle">Latest compliance scores by zone</span></div>
          </div>
          <div className="chart-container short">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={complianceData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" domain={[0, 100]} stroke="#64748b" fontSize={10} />
                <YAxis dataKey="zone" type="category" stroke="#64748b" fontSize={10} width={100} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="score" name="Compliance %" fill="#6366f1" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card animate-in">
          <div className="section-title">
            <div><h3>Scan History</h3><span className="subtitle">Recent shelf scans across the store</span></div>
          </div>
          <div className="data-table-container" style={{ maxHeight: 260, overflowY: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr><th>ID</th><th>Aisle</th><th>Products</th><th>Gaps</th><th>Score</th><th>Status</th></tr>
              </thead>
              <tbody>
                {shelfScans.map(scan => (
                  <tr key={scan.id}>
                    <td style={{ fontWeight: 500, color: 'var(--text-accent)' }}>{scan.id}</td>
                    <td className="truncate" style={{ maxWidth: 120 }}>{scan.aisle}</td>
                    <td>{scan.productsDetected}</td>
                    <td>
                      <span style={{
                        fontWeight: 600,
                        color: scan.gapsFound > 3 ? 'var(--color-danger)' : scan.gapsFound > 1 ? 'var(--color-warning)' : 'var(--color-success)'
                      }}>{scan.gapsFound}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className="progress-bar-track" style={{ width: 50 }}>
                          <div className={`progress-bar-fill ${scan.complianceScore >= 85 ? 'success' : scan.complianceScore >= 70 ? 'warning' : 'danger'}`}
                            style={{ width: `${scan.complianceScore}%` }} />
                        </div>
                        <span style={{ fontSize: '0.78rem' }}>{scan.complianceScore}%</span>
                      </div>
                    </td>
                    <td><span className={`badge ${scan.status}`}>{scan.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
