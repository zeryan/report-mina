import { Badge } from "../common";
import { STATUS_LABELS, STATUS_COLORS } from "../../utils/constants";

export default function StatusBadge({ status }) {
  return (
    <Badge color={STATUS_COLORS[status] || "gray"}>
      {STATUS_LABELS[status] || status}
    </Badge>
  );
}
