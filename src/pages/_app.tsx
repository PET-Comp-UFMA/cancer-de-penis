import "@/shared/styles/globals.css";
import type { AppProps } from "next/app";
import { Box, CssBaseline, ThemeProvider } from "@mui/material";
import theme from "@/config/theme";
import { AdminPreviewProvider } from "@/shared/components/AdminPreviewContext";
import Footer from "@/shared/components/Footer";
import { ScoringSessionProvider } from "@/modules/instrumentos/presentation/ScoringSessionContext";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/500.css";
import "@fontsource/montserrat/600.css";
import "@fontsource/montserrat/700.css";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ScoringSessionProvider>
        <AdminPreviewProvider value={pageProps.adminPreview === true}>
          <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100dvh" }}>
            <Box sx={{ display: "flex", flex: 1, flexDirection: "column", minHeight: 0 }}>
              <Component {...pageProps} />
            </Box>
            <Footer />
          </Box>
        </AdminPreviewProvider>
      </ScoringSessionProvider>
    </ThemeProvider>
  );
}
