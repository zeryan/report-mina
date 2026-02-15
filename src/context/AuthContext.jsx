import { createContext, useContext, useState, useCallback } from "react";
import { ROLES, TIPO_OPERADOR_LABELS } from "../utils/constants";

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children, usuarios }) {
  const [currentUser, setCurrentUser] = useState(null);

  const login = useCallback((userId) => {
    const user = usuarios.find(u => u.id === userId);
    if (user && user.activo) {
      setCurrentUser(user);
      return true;
    }
    return false;
  }, [usuarios]);

  const loginWithPin = useCallback((pin) => {
    const user = usuarios.find(u => u.pin === pin && u.activo);
    if (user) {
      setCurrentUser(user);
      return user;
    }
    return null;
  }, [usuarios]);

  const logout = useCallback(() => {
    setCurrentUser(null);
  }, []);

  const getRolLabel = (rol, tipoOperador) => {
    switch (rol) {
      case ROLES.SUPERINTENDENTE: return "Superintendente";
      case ROLES.INGENIERO: return "Ingeniero";
      case ROLES.JEFE_TURNO: return "Jefe de Turno";
      case ROLES.OPERADOR: return TIPO_OPERADOR_LABELS[tipoOperador] || "Operador";
      default: return rol;
    }
  };

  const value = {
    currentUser,
    login,
    loginWithPin,
    logout,
    isAuthenticated: !!currentUser,
    getRolLabel,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
