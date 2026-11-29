import { linkButtonStyle as baseLinkButtonStyle } from "@/components/dev/publicBoards/publicBoardsStyles";

export {
  pageStyle,
  innerStyle,
  titleStyle,
  subStyle,
  navRowStyle,
  cardStyle,
  cardTitleStyle,
  labelStyle,
  inputStyle,
  textareaStyle,
  linkButtonStyle,
  secondaryLinkStyle,
  listItemStyle,
  metaStyle,
  errorStyle,
} from "@/components/dev/publicBoards/publicBoardsStyles";

export const wideInnerStyle = {
  maxWidth: "960px",
  margin: "0 auto",
};

export const rowStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: "0.65rem 1rem",
  alignItems: "flex-end",
  marginBottom: "0.85rem",
};

export const smallButtonStyle = {
  display: "inline-block",
  padding: "6px 12px",
  background: "#eef2f7",
  color: "#1a1a1a",
  borderRadius: "6px",
  border: "1px solid #c8ccd4",
  fontSize: "0.82rem",
  fontWeight: 500,
  cursor: "pointer",
};

export const dangerButtonStyle = {
  ...baseLinkButtonStyle,
  background: "#b91c1c",
  padding: "8px 14px",
  fontSize: "0.85rem",
};

export const successButtonStyle = {
  ...baseLinkButtonStyle,
  background: "#2d6a4f",
};

export const questionCardStyle = {
  border: "1px solid #e2e6ec",
  borderRadius: "10px",
  padding: "1rem 1.1rem",
  marginBottom: "0.85rem",
  background: "#fafbfc",
};

export const inlineFieldRow = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: "0.75rem",
};