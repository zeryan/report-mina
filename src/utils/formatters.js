export const formatCLP = (n) => {
  if (n === null || n === undefined || isNaN(n)) return "$0";
  return new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(n);
};

export const genId = () => Math.random().toString(36).substr(2, 9);

export const today = () => new Date().toISOString().split("T")[0];

export const formatDate = (dateStr) => {
  return new Date(dateStr + "T12:00:00").toLocaleDateString("es-CL", {
    weekday: "long", year: "numeric", month: "long", day: "numeric"
  });
};
