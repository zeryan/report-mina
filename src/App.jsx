import { useState, useEffect, useCallback, useMemo, createContext, useContext } from "react";
import gistService from "./gistService";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Icon, SyncIndicator, Toast, TabBar, Card, Input, Select, Btn, Badge } from "./components/common";
import { useCalculos } from "./hooks/useCalculos";
import { usePermissions } from "./hooks/usePermissions";
import { ROLES, DEMO_CONFIG, EMPTY_REPORT, TIPO_OPERADOR_LABELS } from "./utils/constants";
import { formatCLP, genId, today } from "./utils/formatters";

// Screens
import LoginScreen from "./screens/LoginScreen";
import OperatorScreen from "./screens/operator/OperatorScreens";
import { JefeDashboard, JefeApproval, JefeAsistencia, JefeOperaciones, JefeCombustible, JefeGastos, JefeResumen } from "./screens/jefe/JefeScreens";
import { IngenieroDashboard, IngenieroPlanificacion, IngenieroApproval } from "./screens/ingeniero/IngenieroScreens";
import { SuperDashboard, SuperApproval, SuperUsuarios, SuperPlanes } from "./screens/superintendente/SuperScreens";

// ===================== CONTEXTO GLOBAL DE DATOS =====================
const DataContext = createContext();
const useData = () => useContext(DataContext);

// ===================== CONFIGURACIÓN SCREEN (shared) =====================
function Configuracion({ config, setConfig, showToast, triggerSave, ghUser, syncState }) {
  const [tab, setTab] = useState("general");
  const tabs = [{ value: "general", label: "General" }, { value: "puntos", label: "Puntos" }, { value: "maquinaria", label: "Maquinaria" }, { value: "personal", label: "Personal" }, { value: "explosivos", label: "Explosivos" }, { value: "tarifas", label: "Tarifas" }, { value: "cuenta", label: "Cuenta" }];
  const updateConfig = (field, val) => setConfig((c) => ({ ...c, [field]: val }));
  const addItem = (field, item) => setConfig((c) => ({ ...c, [field]: [...c[field], { id: genId(), ...item }] }));
  const updateItem = (field, id, updates) => setConfig((c) => ({ ...c, [field]: c[field].map((i) => i.id === id ? { ...i, ...updates } : i) }));
  const removeItem = (field, id) => setConfig((c) => ({ ...c, [field]: c[field].filter((i) => i.id !== id) }));

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-800">Configuración</h2>
      <TabBar tabs={tabs} active={tab} onChange={setTab} />

      {tab === "general" && (
        <Card>
          <Input label="Nombre de la faena" value={config.nombre_faena} onChange={(v) => updateConfig("nombre_faena", v)} />
          <Input label="Gastos generales diarios ($CLP)" type="number" value={config.gastos_generales_dia || ""} onChange={(v) => updateConfig("gastos_generales_dia", v)} min={0} />
          <Input label="Costo combustible/litro ($CLP)" type="number" value={config.costo_combustible_litro || ""} onChange={(v) => updateConfig("costo_combustible_litro", v)} min={0} />
        </Card>
      )}

      {tab === "puntos" && (<>
        {config.puntos_explotacion.map((p) => (
          <Card key={p.id}><div className="flex justify-between items-start"><div className="flex-1 grid grid-cols-2 gap-2">
            <Input label="Nombre" value={p.nombre} onChange={(v) => updateItem("puntos_explotacion", p.id, { nombre: v })} />
            <Input label="Sector" value={p.sector} onChange={(v) => updateItem("puntos_explotacion", p.id, { sector: v })} />
            <Input label="Ley (%)" type="number" value={p.ley_estimada_porcentaje || ""} onChange={(v) => updateItem("puntos_explotacion", p.id, { ley_estimada_porcentaje: v })} min={0} step={0.01} />
            <Input label="Mineral" value={p.tipo_mineral} onChange={(v) => updateItem("puntos_explotacion", p.id, { tipo_mineral: v })} />
          </div><button onClick={() => removeItem("puntos_explotacion", p.id)} className="text-red-400 hover:text-red-600 ml-2 mt-6"><Icon name="trash" size={16} /></button></div></Card>
        ))}
        <Btn onClick={() => addItem("puntos_explotacion", { nombre: "", sector: "", ley_estimada_porcentaje: 0, tipo_mineral: "Cobre" })} variant="secondary" className="w-full"><Icon name="plus" size={16} /> Agregar Punto</Btn>
      </>)}

      {tab === "maquinaria" && (<>
        {config.maquinarias.map((m) => (
          <Card key={m.id}><div className="flex justify-between items-start"><div className="flex-1 grid grid-cols-2 gap-2">
            <Select label="Tipo" value={m.tipo} onChange={(v) => updateItem("maquinarias", m.id, { tipo: v })} options={[{ value: "dumper", label: "Dumper" }, { value: "cargador", label: "Cargador" }, { value: "perforadora", label: "Perforadora" }, { value: "otro", label: "Otro" }]} />
            <Input label="Marca" value={m.marca} onChange={(v) => updateItem("maquinarias", m.id, { marca: v })} />
            <Input label="Modelo" value={m.modelo} onChange={(v) => updateItem("maquinarias", m.id, { modelo: v })} />
            <Input label="$/hora" type="number" value={m.costo_hora || ""} onChange={(v) => updateItem("maquinarias", m.id, { costo_hora: v })} min={0} />
          </div><button onClick={() => removeItem("maquinarias", m.id)} className="text-red-400 hover:text-red-600 ml-2 mt-6"><Icon name="trash" size={16} /></button></div></Card>
        ))}
        <Btn onClick={() => addItem("maquinarias", { tipo: "otro", marca: "", modelo: "", costo_hora: 0, capacidad_m3: 0 })} variant="secondary" className="w-full"><Icon name="plus" size={16} /> Agregar Maquinaria</Btn>
      </>)}

      {tab === "personal" && (<>
        {config.personal.map((p) => (
          <Card key={p.id}><div className="flex justify-between items-start"><div className="flex-1 grid grid-cols-2 gap-2">
            <Input label="Nombre" value={p.nombre} onChange={(v) => updateItem("personal", p.id, { nombre: v })} />
            <Input label="Cargo" value={p.cargo} onChange={(v) => updateItem("personal", p.id, { cargo: v })} />
            <Input label="$/día" type="number" value={p.costo_dia || ""} onChange={(v) => updateItem("personal", p.id, { costo_dia: v })} min={0} />
            <Select label="Turno" value={p.turno} onChange={(v) => updateItem("personal", p.id, { turno: v })} options={[{ value: "dia", label: "Día" }, { value: "noche", label: "Noche" }]} />
          </div><button onClick={() => removeItem("personal", p.id)} className="text-red-400 hover:text-red-600 ml-2 mt-6"><Icon name="trash" size={16} /></button></div></Card>
        ))}
        <Btn onClick={() => addItem("personal", { nombre: "", cargo: "", costo_dia: 0, turno: "dia" })} variant="secondary" className="w-full"><Icon name="plus" size={16} /> Agregar Personal</Btn>
      </>)}

      {tab === "explosivos" && (<>
        {config.explosivos_catalogo.map((e) => (
          <Card key={e.id}><div className="flex justify-between items-start"><div className="flex-1 grid grid-cols-3 gap-2">
            <Input label="Nombre" value={e.nombre} onChange={(v) => updateItem("explosivos_catalogo", e.id, { nombre: v })} />
            <Select label="Unidad" value={e.unidad} onChange={(v) => updateItem("explosivos_catalogo", e.id, { unidad: v })} options={[{ value: "kg", label: "kg" }, { value: "m", label: "m" }, { value: "unidad", label: "Und" }]} />
            <Input label="$/und" type="number" value={e.costo_unitario || ""} onChange={(v) => updateItem("explosivos_catalogo", e.id, { costo_unitario: v })} min={0} />
          </div><button onClick={() => removeItem("explosivos_catalogo", e.id)} className="text-red-400 hover:text-red-600 ml-2 mt-6"><Icon name="trash" size={16} /></button></div></Card>
        ))}
        <Btn onClick={() => addItem("explosivos_catalogo", { nombre: "", unidad: "kg", costo_unitario: 0 })} variant="secondary" className="w-full"><Icon name="plus" size={16} /> Agregar Explosivo</Btn>
      </>)}

      {tab === "tarifas" && (
        <Card>
          <Input label="Precio cobre (USD/lb)" type="number" value={config.tarifas_enami.precio_base_lb_usd || ""} onChange={(v) => setConfig((c) => ({ ...c, tarifas_enami: { ...c.tarifas_enami, precio_base_lb_usd: v } }))} min={0} step={0.01} />
          <Input label="Tipo cambio (USD→CLP)" type="number" value={config.tarifas_enami.tipo_cambio_usd_clp || ""} onChange={(v) => setConfig((c) => ({ ...c, tarifas_enami: { ...c.tarifas_enami, tipo_cambio_usd_clp: v } }))} min={0} />
          <Input label="Maquila (USD/ton)" type="number" value={config.tarifas_enami.maquila_usd_ton || ""} onChange={(v) => setConfig((c) => ({ ...c, tarifas_enami: { ...c.tarifas_enami, maquila_usd_ton: v } }))} min={0} step={0.1} />
        </Card>
      )}

      {tab === "cuenta" && (
        <Card>
          {ghUser ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Icon name="github" size={24} />
                <div><p className="text-sm font-medium text-gray-800">{ghUser}</p><p className="text-xs text-gray-400">Conectado via GitHub Gist</p></div>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <SyncIndicator syncState={syncState} /><span>{syncState === "synced" ? "Datos sincronizados" : syncState === "syncing" ? "Sincronizando..." : syncState === "pending" ? "Cambios pendientes" : syncState === "error" ? "Error de sync" : "Sin conexión"}</span>
              </div>
              <Btn onClick={() => gistService.forceSync()} variant="secondary" size="sm" className="w-full"><Icon name="sync" size={14} /> Forzar sincronización</Btn>
              <Btn onClick={() => { gistService.logout(); window.location.reload(); }} variant="danger" size="sm" className="w-full">Desconectar</Btn>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-sm text-gray-500 mb-3">Modo local (sin GitHub)</p>
              <Btn onClick={() => window.location.reload()} variant="secondary" size="sm">Conectar GitHub</Btn>
            </div>
          )}
        </Card>
      )}

      <Btn onClick={() => { triggerSave(); showToast("Configuración guardada"); }} variant="primary" className="w-full"><Icon name="save" size={16} /> Guardar Configuración</Btn>
    </div>
  );
}

// ===================== NAV ITEMS POR ROL =====================
function getNavItems(rol) {
  switch (rol) {
    case ROLES.OPERADOR:
      return [
        { id: "mi_reporte", icon: "mining", label: "Mi Reporte" },
      ];
    case ROLES.JEFE_TURNO:
      return [
        { id: "dashboard", icon: "dashboard", label: "Inicio" },
        { id: "aprobaciones", icon: "inbox", label: "Aprobar" },
        { id: "asistencia", icon: "users", label: "Asistencia" },
        { id: "operaciones", icon: "mining", label: "Operaciones" },
        { id: "combustible", icon: "fuel", label: "Combustible" },
        { id: "gastos", icon: "expense", label: "Gastos" },
        { id: "resumen", icon: "report", label: "Resumen" },
      ];
    case ROLES.INGENIERO:
      return [
        { id: "dashboard", icon: "dashboard", label: "Inicio" },
        { id: "planificacion", icon: "plan", label: "Planes" },
        { id: "aprobaciones", icon: "inbox", label: "Aprobar" },
        { id: "config", icon: "settings", label: "Config" },
      ];
    case ROLES.SUPERINTENDENTE:
      return [
        { id: "dashboard", icon: "dashboard", label: "Inicio" },
        { id: "aprobaciones", icon: "inbox", label: "Aprobar" },
        { id: "usuarios", icon: "users", label: "Usuarios" },
        { id: "planes", icon: "plan", label: "Planes" },
        { id: "config", icon: "settings", label: "Config" },
      ];
    default:
      return [{ id: "dashboard", icon: "dashboard", label: "Inicio" }];
  }
}

// ===================== MAIN APP CONTENT (post-login) =====================
function AppContent({ config, setConfig, reports, setReports, operatorData, setOperatorData, planes, setPlanes, selectedDate, setSelectedDate, ghUser, syncState, triggerSave }) {
  const { currentUser, logout, getRolLabel } = useAuth();
  const [screen, setScreen] = useState(currentUser.rol === ROLES.OPERADOR ? "mi_reporte" : "dashboard");
  const [toast, setToast] = useState(null);
  const showToast = useCallback((msg, type = "success") => setToast({ message: msg, type }), []);

  const report = reports[selectedDate] || { ...EMPTY_REPORT, fecha: selectedDate };
  const updateReport = useCallback((updates) => {
    setReports((prev) => ({
      ...prev,
      [selectedDate]: { ...(prev[selectedDate] || { ...EMPTY_REPORT, fecha: selectedDate }), ...updates }
    }));
  }, [selectedDate, setReports]);

  const calculos = useCalculos(config, report);
  const navItems = getNavItems(currentUser.rol);

  // Operator data for current user and date
  const myOperatorData = (operatorData || []).find(d => d.autor_id === currentUser.id && d.fecha === selectedDate);

  const handleOperatorSave = (record) => {
    setOperatorData(prev => {
      const arr = [...(prev || [])];
      const idx = arr.findIndex(d => d.id === record.id);
      if (idx >= 0) arr[idx] = record; else arr.push(record);
      return arr;
    });
    triggerSave();
  };

  const handleUpdateApprovalItem = (itemId, updates) => {
    setOperatorData(prev => (prev || []).map(d => d.id === itemId ? { ...d, ...updates } : d));
    triggerSave();
  };

  const handleSavePlan = (plan) => {
    setPlanes(prev => {
      const arr = [...(prev || [])];
      const idx = arr.findIndex(p => p.id === plan.id);
      if (idx >= 0) arr[idx] = plan; else arr.push(plan);
      return arr;
    });
    triggerSave();
  };

  const handleDeletePlan = (planId) => {
    setPlanes(prev => (prev || []).filter(p => p.id !== planId));
    triggerSave();
  };

  const handleUpdateUsuarios = (newUsuarios) => {
    setConfig(prev => ({ ...prev, usuarios: newUsuarios }));
    triggerSave();
  };

  // Render screen based on role and current screen
  const renderScreen = () => {
    // Operador
    if (currentUser.rol === ROLES.OPERADOR) {
      return <OperatorScreen currentUser={currentUser} config={config} operatorData={myOperatorData} onSave={handleOperatorSave} onSubmit={handleOperatorSave} showToast={showToast} />;
    }

    // Jefe de Turno
    if (currentUser.rol === ROLES.JEFE_TURNO) {
      switch (screen) {
        case "dashboard": return <JefeDashboard config={config} report={report} calculos={calculos} />;
        case "aprobaciones": return <JefeApproval operatorData={operatorData} onUpdateItem={handleUpdateApprovalItem} allUsers={config.usuarios} />;
        case "asistencia": return <JefeAsistencia config={config} report={report} updateReport={updateReport} showToast={showToast} triggerSave={triggerSave} />;
        case "operaciones": return <JefeOperaciones config={config} report={report} updateReport={updateReport} showToast={showToast} triggerSave={triggerSave} calculos={calculos} />;
        case "combustible": return <JefeCombustible config={config} report={report} updateReport={updateReport} showToast={showToast} triggerSave={triggerSave} />;
        case "gastos": return <JefeGastos report={report} updateReport={updateReport} showToast={showToast} triggerSave={triggerSave} />;
        case "resumen": return <JefeResumen config={config} report={report} updateReport={updateReport} showToast={showToast} triggerSave={triggerSave} calculos={calculos} />;
        default: return <JefeDashboard config={config} report={report} calculos={calculos} />;
      }
    }

    // Ingeniero
    if (currentUser.rol === ROLES.INGENIERO) {
      switch (screen) {
        case "dashboard": return <IngenieroDashboard config={config} reports={reports} planes={planes} calculos={calculos} />;
        case "planificacion": return <IngenieroPlanificacion config={config} planes={planes} onSavePlan={handleSavePlan} onDeletePlan={handleDeletePlan} currentUser={currentUser} showToast={showToast} />;
        case "aprobaciones": return <IngenieroApproval jefeData={operatorData} onUpdateItem={handleUpdateApprovalItem} allUsers={config.usuarios} />;
        case "config": return <Configuracion config={config} setConfig={setConfig} showToast={showToast} triggerSave={triggerSave} ghUser={ghUser} syncState={syncState} />;
        default: return <IngenieroDashboard config={config} reports={reports} planes={planes} calculos={calculos} />;
      }
    }

    // Superintendente
    if (currentUser.rol === ROLES.SUPERINTENDENTE) {
      switch (screen) {
        case "dashboard": return <SuperDashboard config={config} calculos={calculos} planes={planes} operatorData={operatorData} allUsers={config.usuarios} />;
        case "aprobaciones": return <SuperApproval ingenieroData={operatorData} onUpdateItem={handleUpdateApprovalItem} allUsers={config.usuarios} />;
        case "usuarios": return <SuperUsuarios usuarios={config.usuarios} onUpdateUsuarios={handleUpdateUsuarios} showToast={showToast} />;
        case "planes": return <SuperPlanes config={config} planes={planes} />;
        case "config": return <Configuracion config={config} setConfig={setConfig} showToast={showToast} triggerSave={triggerSave} ghUser={ghUser} syncState={syncState} />;
        default: return <SuperDashboard config={config} calculos={calculos} planes={planes} operatorData={operatorData} allUsers={config.usuarios} />;
      }
    }

    return <div className="text-center text-gray-500 py-8">Rol no reconocido</div>;
  };

  const rolColor = {
    [ROLES.SUPERINTENDENTE]: "from-purple-700 to-purple-600",
    [ROLES.INGENIERO]: "from-blue-700 to-blue-600",
    [ROLES.JEFE_TURNO]: "from-amber-700 to-amber-600",
    [ROLES.OPERADOR]: "from-emerald-700 to-emerald-600",
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className={`bg-gradient-to-r ${rolColor[currentUser.rol] || "from-amber-700 to-amber-600"} text-white px-4 py-3 shadow-md flex items-center justify-between sticky top-0 z-40`}>
        <div className="flex items-center gap-2">
          <span className="text-xl">⛏️</span>
          <div>
            <span className="font-bold text-sm">Report Mina</span>
            <p className="text-[10px] opacity-75">{currentUser.nombre} · {getRolLabel(currentUser.rol, currentUser.tipo_operador)}</p>
          </div>
          <SyncIndicator syncState={syncState} />
        </div>
        <div className="flex items-center gap-2">
          <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-white/10 border border-white/30 text-white rounded-lg px-2 py-1 text-xs" />
          <button onClick={logout} className="text-white/70 hover:text-white" title="Cerrar sesión">
            <Icon name="x" size={18} />
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4 pb-24 max-w-lg mx-auto w-full">
        {renderScreen()}
      </main>

      {navItems.length > 1 && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-40">
          <div className="flex justify-around max-w-lg mx-auto">
            {navItems.map((item) => (
              <button key={item.id} onClick={() => setScreen(item.id)}
                className={`flex flex-col items-center py-2 px-1 min-w-0 flex-1 transition-colors ${screen === item.id ? "text-amber-600" : "text-gray-400"}`}>
                <Icon name={item.icon} size={18} /><span className="text-[10px] mt-0.5 truncate">{item.label}</span>
              </button>
            ))}
          </div>
        </nav>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

// ===================== APP PRINCIPAL =====================
export default function App() {
  const [authenticated, setAuthenticated] = useState(gistService.isConfigured() ? "loading" : false);
  const [ghUser, setGhUser] = useState(null);
  const [config, setConfig] = useState(DEMO_CONFIG);
  const [reports, setReports] = useState({});
  const [operatorData, setOperatorData] = useState([]);
  const [planes, setPlanes] = useState([]);
  const [selectedDate, setSelectedDate] = useState(today());
  const [syncState, setSyncState] = useState("synced");
  const [userLoggedIn, setUserLoggedIn] = useState(null); // userId for AuthProvider

  useEffect(() => {
    return gistService.onStateChange((event) => setSyncState(event));
  }, []);

  // Auto-login si hay token
  useEffect(() => {
    if (authenticated !== "loading") return;
    (async () => {
      const result = await gistService.verifyToken();
      if (result.ok) {
        setGhUser(result.user);
        const data = await gistService.loadData();
        if (data?.config) setConfig(data.config);
        if (data?.reports) setReports(data.reports);
        if (data?.operatorData) setOperatorData(data.operatorData);
        if (data?.planes) setPlanes(data.planes);
        setAuthenticated(true);
      } else {
        const local = gistService.loadLocal();
        if (local.config) setConfig(local.config);
        if (local.reports) setReports(local.reports);
        setAuthenticated(true);
      }
    })();
  }, [authenticated]);

  const triggerSave = useCallback(() => {
    setTimeout(() => {
      setConfig((currentConfig) => {
        setReports((currentReports) => {
          setOperatorData((currentOpData) => {
            setPlanes((currentPlanes) => {
              gistService.save(currentConfig, {
                ...currentReports,
                _operatorData: currentOpData,
                _planes: currentPlanes,
              });
              return currentPlanes;
            });
            return currentOpData;
          });
          return currentReports;
        });
        return currentConfig;
      });
    }, 100);
  }, []);

  const handleLogin = (userId) => {
    if (userId === null) {
      // Modo sin GitHub y sin usuario — legacy mode
      const local = gistService.loadLocal();
      if (local.config) setConfig(local.config);
      setAuthenticated(true);
      // Auto-login as jefe_turno for backward compat
      setUserLoggedIn("u_jefe");
      return;
    }
    setUserLoggedIn(userId);
  };

  const handleGitHubLogin = async (user, avatar) => {
    setGhUser(user);
    const data = await gistService.loadData();
    if (data?.config) setConfig(data.config);
    if (data?.reports) setReports(data.reports);
    if (data?.operatorData) setOperatorData(data.operatorData);
    if (data?.planes) setPlanes(data.planes);
    setAuthenticated(true);
  };

  // Loading screen
  if (authenticated === "loading") {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <span className="text-5xl">⛏️</span>
          <p className="text-amber-500 mt-3 text-sm animate-pulse">Cargando Report Mina...</p>
        </div>
      </div>
    );
  }

  // Login screen
  if (!authenticated || !userLoggedIn) {
    return (
      <LoginScreen
        onLogin={(userId) => {
          handleLogin(userId);
          if (!authenticated) setAuthenticated(true);
        }}
        onGitHubLogin={handleGitHubLogin}
        usuarios={config.usuarios || DEMO_CONFIG.usuarios}
      />
    );
  }

  // Main app with Auth
  return (
    <AuthProvider usuarios={config.usuarios || DEMO_CONFIG.usuarios}>
      <AuthAutoLogin userId={userLoggedIn}>
        <AppContent
          config={config} setConfig={setConfig}
          reports={reports} setReports={setReports}
          operatorData={operatorData} setOperatorData={setOperatorData}
          planes={planes} setPlanes={setPlanes}
          selectedDate={selectedDate} setSelectedDate={setSelectedDate}
          ghUser={ghUser} syncState={syncState} triggerSave={triggerSave}
        />
      </AuthAutoLogin>
    </AuthProvider>
  );
}

// Helper to auto-login after auth provider mounts
function AuthAutoLogin({ userId, children }) {
  const { login, isAuthenticated } = useAuth();
  useEffect(() => {
    if (!isAuthenticated && userId) {
      login(userId);
    }
  }, [userId, isAuthenticated, login]);

  const { currentUser } = useAuth();
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <span className="text-5xl">⛏️</span>
          <p className="text-amber-500 mt-3 text-sm animate-pulse">Iniciando sesión...</p>
        </div>
      </div>
    );
  }
  return children;
}
