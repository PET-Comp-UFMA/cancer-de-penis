import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import { AppBar, Box, IconButton, Link, Toolbar, Tooltip } from "@mui/material";
import NextLink from "next/link";
import { headerNavLinkSx } from "@/shared/components/headerNavLinkSx";

const FOREST_GREEN = "#015D67";
export type AdminActivePage = "forms" | "help";

export function AdminHeader({
  activePage = "forms",
  onLogout,
  loggingOut,
}: {
  activePage?: AdminActivePage;
  onLogout: () => void;
  loggingOut: boolean;
}) {
  const formsAreActive = activePage === "forms";
  const helpIsActive = activePage === "help";

  return (
    <AppBar component="header" elevation={0} position="sticky" sx={{ bgcolor: FOREST_GREEN, zIndex: 1201 }}>
      <Toolbar sx={{ display: "flex", justifyContent: "space-between", px: { xs: 1, sm: 2 } }}>
        <Link
          component={NextLink}
          href="/admin/formularios"
          aria-label="Câncer de Pênis, Meus formulários"
          aria-current={formsAreActive ? "page" : undefined}
          sx={{ alignItems: "center", display: "flex" }}
        >
          <Box component="img" src="/logo-avaliapen.svg" alt="Câncer de Pênis" sx={{ height: { xs: 42, sm: 60 } }} />
        </Link>

        <Box component="nav" aria-label="Navegação administrativa" sx={{ alignItems: "center", display: "flex", gap: { xs: 1, sm: 2.5, md: 10 }, minWidth: 0, px: { xs: 0, md: 2 } }}>
          <Link component={NextLink} href="/admin/formularios" underline="none" aria-current={formsAreActive ? "page" : undefined} sx={headerNavLinkSx(formsAreActive)}>
            Meus Formulários
          </Link>
          <Link component={NextLink} href="/admin/ajuda" underline="none" aria-current={helpIsActive ? "page" : undefined} sx={headerNavLinkSx(helpIsActive)}>
            Ajuda
          </Link>
          <Tooltip title="Sair">
            <span>
              <IconButton aria-label="Sair" color="inherit" disabled={loggingOut} onClick={onLogout}>
                <LogoutRoundedIcon />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
