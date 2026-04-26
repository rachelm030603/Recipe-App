import { useState, useRef, useCallback } from "react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

const STEP = { IDLE: "idle", PREVIEW: "preview", LOADING: "loading", RESULT: "result", ERROR: "error" };

export default function App() {
  const [step, setStep] = useState(STEP.IDLE);
  const [preview, setPreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("ingredients");
  const [dragOver, setDragOver] = useState(false);

  const fileRef = useRef();
  const cameraRef = useRef();

  const loadImage = useCallback((file) => {
    if (!file || !file.type.startsWith("image/")) return;
    setImageFile(file);
    setPreview(URL.createObjectURL(file));
    setStep(STEP.PREVIEW);
    setData(null);
    setError(null);
  }, []);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    loadImage(e.dataTransfer.files[0]);
  };

  const analyze = async () => {
    if (!imageFile) return;
    setStep(STEP.LOADING);

    const form = new FormData();
    form.append("image", imageFile);

    try {
      const res = await fetch(`${API_URL}/analyze`, { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Server error");
      setData(json.data);
      setActiveTab("ingredients");
      setStep(STEP.RESULT);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
      setStep(STEP.ERROR);
    }
  };

  const reset = () => {
    setStep(STEP.IDLE);
    setPreview(null);
    setImageFile(null);
    setData(null);
    setError(null);
  };

  return (
    <div className="app">
      {/* ── Header ── */}
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-leaf">🌿</span>
            <span className="logo-text">Mise en Place</span>
          </div>
          <p className="tagline">Snap your ingredients. Get a recipe instantly.</p>
        </div>
        <div className="header-blob" />
      </header>

      <main className="main">
        {/* ── IDLE — Upload zone ── */}
        {step === STEP.IDLE && (
          <div className="card fade-in">
            <div
              className={`drop-zone ${dragOver ? "drag-active" : ""}`}
              onClick={() => fileRef.current.click()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              <div className="drop-icon">📸</div>
              <h2>Drop a photo here</h2>
              <p>or click to browse from your device</p>
            </div>

            <div className="divider"><span>or</span></div>

            <button className="btn btn-camera" onClick={() => cameraRef.current.click()}>
              <span>📷</span> Take a photo
            </button>

            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => loadImage(e.target.files[0])} />
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => loadImage(e.target.files[0])} />

            <p className="hint">Supports JPEG, PNG, WebP — up to 10MB</p>
          </div>
        )}

        {/* ── PREVIEW — show image before sending ── */}
        {(step === STEP.PREVIEW || step === STEP.ERROR) && (
          <div className="card fade-in">
            <div className="preview-wrap">
              <img src={preview} alt="Selected ingredients" className="preview-img" />
              <span className="preview-badge">Ready to analyze</span>
            </div>

            {step === STEP.ERROR && (
              <div className="error-box">
                <span>⚠️</span> {error}
              </div>
            )}

            <button className="btn btn-primary" onClick={analyze}>
              <span>✨</span> Identify Ingredients & Get Recipe
            </button>
            <button className="btn btn-ghost" onClick={reset}>Choose a different photo</button>
          </div>
        )}

        {/* ── LOADING ── */}
        {step === STEP.LOADING && (
          <div className="card card-loading fade-in">
            <div className="preview-wrap">
              <img src={preview} alt="Analyzing" className="preview-img preview-blur" />
              <div className="loading-overlay">
                <div className="spinner" />
                <p className="loading-label">Gemini is reading your ingredients…</p>
              </div>
            </div>
            <div className="loading-steps">
              <LoadingStep label="Detecting ingredients" delay="0s" />
              <LoadingStep label="Crafting the perfect recipe" delay="1.2s" />
              <LoadingStep label="Adding chef's tips" delay="2.4s" />
            </div>
          </div>
        )}

        {/* ── RESULT ── */}
        {step === STEP.RESULT && data && (
          <div className="fade-in">
            {/* Recipe header card */}
            <div className="recipe-hero">
              <div className="recipe-hero-img-wrap">
                <img src={preview} alt="Ingredients" className="recipe-hero-img" />
                <div className="recipe-hero-gradient" />
                <div className="recipe-hero-text">
                  <span className="cuisine-badge">{data.recipe.cuisine}</span>
                  <h1 className="recipe-name">{data.recipe.name}</h1>
                  <p className="recipe-desc">{data.recipe.description}</p>
                </div>
              </div>
              <div className="recipe-meta">
                <MetaStat icon="⏱" label="Prep" value={data.recipe.prepTime} />
                <MetaStat icon="🔥" label="Cook" value={data.recipe.cookTime} />
                <MetaStat icon="⏰" label="Total" value={data.recipe.totalTime} />
                <MetaStat icon="👥" label="Serves" value={data.recipe.servings} />
                <MetaStat icon="📊" label="Level" value={data.recipe.difficulty} highlight />
              </div>
            </div>

            {/* Tabs */}
            <div className="card card-tabs">
              <div className="tabs">
                <button className={`tab ${activeTab === "ingredients" ? "active" : ""}`} onClick={() => setActiveTab("ingredients")}>
                  Ingredients ({data.ingredients.length})
                </button>
                <button className={`tab ${activeTab === "steps" ? "active" : ""}`} onClick={() => setActiveTab("steps")}>
                  Method ({data.recipe.steps.length} steps)
                </button>
                {data.recipe.tips?.length > 0 && (
                  <button className={`tab ${activeTab === "tips" ? "active" : ""}`} onClick={() => setActiveTab("tips")}>
                    Chef's Tips
                  </button>
                )}
              </div>

              <div className="tab-content">
                {activeTab === "ingredients" && (
                  <ul className="ingredient-list">
                    {data.ingredients.map((ing, i) => (
                      <li key={i} className="ingredient-item">
                        <span className="ingredient-dot" />
                        <div>
                          <span className="ingredient-name">{ing.name}</span>
                          {ing.quantity && <span className="ingredient-qty"> — {ing.quantity}</span>}
                          {ing.notes && <p className="ingredient-note">{ing.notes}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {activeTab === "steps" && (
                  <ol className="step-list">
                    {data.recipe.steps.map((s) => (
                      <li key={s.step} className="step-item">
                        <div className="step-num">{s.step}</div>
                        <div>
                          <p className="step-title">{s.title}</p>
                          <p className="step-instruction">{s.instruction}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}

                {activeTab === "tips" && (
                  <ul className="tips-list">
                    {data.recipe.tips.map((tip, i) => (
                      <li key={i} className="tip-item">
                        <span className="tip-icon">💡</span>
                        <p>{tip}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <button className="btn btn-ghost btn-new" onClick={reset}>
              📸 Analyze another photo
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

function MetaStat({ icon, label, value, highlight }) {
  return (
    <div className={`meta-stat ${highlight ? "highlight" : ""}`}>
      <span className="meta-icon">{icon}</span>
      <span className="meta-value">{value}</span>
      <span className="meta-label">{label}</span>
    </div>
  );
}

function LoadingStep({ label, delay }) {
  return (
    <div className="loading-step" style={{ animationDelay: delay }}>
      <div className="loading-dot" />
      <span>{label}</span>
    </div>
  );
}
