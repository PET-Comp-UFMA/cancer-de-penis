export function headerNavLinkSx(active: boolean) {
  return {
    color: "#fff",
    fontSize: { xs: "12px", sm: "1rem" },
    fontWeight: 500,
    pb: { xs: "4px", sm: "6px" },
    position: "relative",
    whiteSpace: "nowrap",
    "&::after": {
      bgcolor: "#fff",
      bottom: 0,
      content: '""',
      height: "2px",
      left: 0,
      position: "absolute",
      transform: active ? "scaleX(1)" : "scaleX(0)",
      transition: "transform 0.2s ease-in-out",
      width: "100%",
    },
    "&:hover::after": { transform: "scaleX(1)" },
  };
}
