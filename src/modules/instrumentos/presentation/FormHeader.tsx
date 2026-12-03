"use client";

import { AppBar, Box, Drawer, IconButton, Link, List, ListItem, ListItemText, Toolbar } from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import { useState } from "react";
import { useRouter } from "next/router";
import {
  getFormAuthorsPath,
  getFormBasePath,
  type FormDefinition,
} from "../domain/form-definitions";

type FormHeaderProps = { form: FormDefinition };

export default function FormHeader({ form }: FormHeaderProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const currentPath = router.asPath.split(/[?#]/, 1)[0].replace(/\/$/, "");
  const navLabel = `Navegação do formulário ${form.title}`;
  const menuItems = [
    { label: "Avaliação", href: getFormBasePath(form) },
    { label: "Autores", href: getFormAuthorsPath(form) },
    { label: "Página Inicial", href: "/" },
  ].map((item) => ({ ...item, active: currentPath === item.href }));
  // Match the main site header styling and let the mobile drawer sit above the bar.
  return <>
    <AppBar position="sticky" elevation={0} sx={{ bgcolor: "#015D67" }}>
      <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
        <Box component="a" href="/" aria-label="Câncer de Pênis, Página Inicial" sx={{ display: "flex", alignItems: "center" }}>
          <Box component="img" src="/logo-avaliapen.svg" alt="Câncer de Pênis" sx={{ height: 60 }} />
        </Box>
        <Box component="nav" aria-label={navLabel} sx={{ display: { xs: "none", md: "flex" }, gap: { md: 4, lg: 10 }, px: 2 }}>
          {menuItems.map((item) => <Link key={item.label} href={item.href} underline="none" aria-current={item.active ? "page" : undefined} sx={{ color: "#fff", fontWeight: 500, position: "relative", pb: "6px", whiteSpace: "nowrap", "&::after": { content: '""', position: "absolute", left: 0, bottom: 0, width: "100%", height: "2px", bgcolor: "#fff", transform: item.active ? "scaleX(1)" : "scaleX(0)", transition: "transform 0.2s ease-in-out" }, "&:hover::after": { transform: "scaleX(1)" } }}>{item.label}</Link>)}
        </Box>
        <IconButton aria-label="Abrir menu" aria-expanded={open} onClick={() => setOpen(true)} sx={{ display: { xs: "flex", md: "none" }, color: "#fff" }}>
          <MenuIcon />
        </IconButton>
      </Toolbar>
    </AppBar>
    <Drawer anchor="right" open={open} onClose={() => setOpen(false)}>
      <Box component="nav" aria-label={navLabel} sx={{ width: 260, bgcolor: "#015D67", height: "100%", color: "#fff", p: 2 }}>
        <List component="div">
          {menuItems.map((item) => <ListItem key={item.label} component="a" href={item.href} aria-current={item.active ? "page" : undefined} onClick={() => setOpen(false)}>
            <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: item.active ? 700 : 400 }} />
          </ListItem>)}
        </List>
      </Box>
    </Drawer>
  </>;
}
