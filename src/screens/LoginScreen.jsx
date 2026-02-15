import { useState } from "react";
import { Icon, Btn } from "../components/common";
import { ROLES, TIPO_OPERADOR_LABELS } from "../utils/constants";
import gistService from "../gistService";

const ROL_ICONS = {
  superintendente: "eye",
  ingeniero: "plan",
  jefe_turno: "report",
  operador: "mining"
};

const ROL_COLORS = {
  superintendente: "from-purple-600 to-purple-500",
  ingeniero: "from-blue-600 to-blue-500",
  jefe_turno: "from-amber-600 to-amber-500",
  operador: "from-emerald-600 to-emerald-500"
};

export default function LoginScreen({ onLogin, onGitHubLogin, usuarios }) {
  const [mode, setMode] = useState("select"); // "select" | "pin" | "github"
  const [selectedUser, setSelectedUser] = useState(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [ghToken, setGhToken] = useState("");
  const [ghLoading, setGhLoading] = useState(false);

  // Agrupar usuarios por rol
  const grouped = {};
  (usuarios || []).filter(u => u.activo).forEach(u => {
    const key = u.rol;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(u);
  });

  const rolOrder = [ROLES.SUPERINTENDENTE, ROLES.INGENIERO, ROLES.JEFE_TURNO, ROLES.OPERADOR];

  const handleSelectUser = (user) => {
    setSelectedUser(user);
    setMode("pin");
    setPin("");
    setError("");
  };

  const handlePinSubmit = () => {
    if (pin === selectedUser.pin) {
      onLogin(selectedUser.id);
    } else {
      setError("PIN incorrecto");
      setPin("");
    }
  };

  const handleGitHubLogin = async () => {
    if (!ghToken.trim()) { setError("Ingresa tu token"); return; }
    setGhLoading(true);
    setError("");
    gistService.setToken(ghToken.trim());
    const result = await gistService.verifyToken();
    if (result.ok) {
      onGitHubLogin(result.user, result.avatar);
    } else {
      setError(result.error);
      gistService.logout();
    }
    setGhLoading(false);
  };

  const getRolLabel = (rol) => {
    switch (rol) {
      case ROLES.SUPERINTENDENTE: return "Superintendente";
      case ROLES.INGENIERO: return "Ingeniero";
      case ROLES.JEFE_TURNO: return "Jefe de Turno";
      case ROLES.OPERADOR: return "Operadores";
      default: return rol;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm">
        <div className="text-center mb-6">
          <span className="text-4xl">⛏️</span>
          <h1 className="text-xl font-bold text-gray-800 mt-2">Report Mina</h1>
          <p className="text-sm text-gray-500 mt-1">Control Operacional Minero</p>
        </div>

        {mode === "select" && (
          <div className="space-y-3">
            <p className="text-sm text-gray-600 text-center mb-4">Selecciona tu usuario</p>
            {rolOrder.map(rol => {
              const users = grouped[rol];
              if (!users || users.length === 0) return null;
              return (
                <div key={rol}>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">{getRolLabel(rol)}</p>
                  {users.map(user => (
                    <button key={user.id} onClick={() => handleSelectUser(user)}
                      className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors text-left mb-1">
                      <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${ROL_COLORS[rol]} flex items-center justify-center text-white`}>
                        <Icon name={ROL_ICONS[rol]} size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-800">{user.nombre}</p>
                        <p className="text-xs text-gray-400">
                          {rol === ROLES.OPERADOR ? TIPO_OPERADOR_LABELS[user.tipo_operador] : getRolLabel(rol)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              );
            })}

            <div className="pt-4 border-t border-gray-100">
              <button onClick={() => setMode("github")} className="w-full flex items-center justify-center gap-2 bg-gray-900 text-white rounded-lg px-4 py-3 hover:bg-gray-800 transition-colors">
                <Icon name="github" size={18} />
                <span className="text-sm font-medium">Conectar con GitHub</span>
              </button>
              <button onClick={() => onLogin(null)} className="w-full text-gray-400 hover:text-gray-600 text-xs py-2 mt-2 transition-colors">
                Usar sin cuenta (solo localStorage)
              </button>
            </div>
          </div>
        )}

        {mode === "pin" && selectedUser && (
          <div className="space-y-4">
            <button onClick={() => setMode("select")} className="text-sm text-gray-400 hover:text-gray-600 flex items-center gap-1">
              ← Volver
            </button>
            <div className="text-center">
              <div className={`w-16 h-16 rounded-full bg-gradient-to-br ${ROL_COLORS[selectedUser.rol]} flex items-center justify-center text-white mx-auto mb-3`}>
                <Icon name={ROL_ICONS[selectedUser.rol]} size={28} />
              </div>
              <p className="text-lg font-bold text-gray-800">{selectedUser.nombre}</p>
              <p className="text-sm text-gray-500">
                {selectedUser.rol === ROLES.OPERADOR
                  ? TIPO_OPERADOR_LABELS[selectedUser.tipo_operador]
                  : getRolLabel(selectedUser.rol)
                }
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1 text-center">Ingresa tu PIN</label>
              <input type="password" value={pin} onChange={(e) => setPin(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handlePinSubmit()}
                maxLength={4} placeholder="••••"
                className="w-full px-3 py-3 bg-gray-50 border border-gray-300 rounded-lg text-2xl text-center tracking-[0.5em] focus:ring-2 focus:ring-amber-500 focus:border-amber-500" />
            </div>
            {error && <p className="text-red-500 text-xs text-center bg-red-50 rounded-lg px-3 py-2">{error}</p>}
            <Btn onClick={handlePinSubmit} variant="primary" className="w-full">Ingresar</Btn>
          </div>
        )}

        {mode === "github" && (
          <div className="space-y-4">
            <button onClick={() => setMode("select")} className="text-sm text-gray-400 hover:text-gray-600 flex items-center gap-1">
              ← Volver
            </button>
            <div className="flex items-center gap-2 bg-gray-900 text-white rounded-lg px-4 py-3">
              <Icon name="github" size={20} />
              <span className="text-sm font-medium">Conectar con GitHub</span>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Personal Access Token</label>
              <input type="password" value={ghToken} onChange={(e) => setGhToken(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleGitHubLogin()}
                placeholder="ghp_xxxxxxxxxxxx"
                className="w-full px-3 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500" />
            </div>
            {error && <p className="text-red-500 text-xs bg-red-50 rounded-lg px-3 py-2">{error}</p>}
            <Btn onClick={handleGitHubLogin} disabled={ghLoading} variant="primary" className="w-full">
              {ghLoading ? "Verificando..." : "Conectar"}
            </Btn>
            <details className="mt-2">
              <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600">Como obtener un token</summary>
              <ol className="text-xs text-gray-500 mt-2 space-y-1 list-decimal pl-4">
                <li>Ve a <strong>github.com/settings/tokens</strong></li>
                <li>Click <strong>Generate new token (classic)</strong></li>
                <li>Marca solo el scope: <strong>gist</strong></li>
                <li>Copia el token y pegalo arriba</li>
              </ol>
            </details>
          </div>
        )}
      </div>
    </div>
  );
}
