import { useRef } from 'react';
import { Box } from '@mui/material';
import useQueryParams from '../../hooks/useQueryParams.js';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import { isEmbedded } from '../../config/runtime.js';
import useWindowFill from './useWindowFill.js';

export default function Layout({ children }) {
  const { embed, hidePanel } = useQueryParams();
  // Mounted inside another site's page: that page supplies the gutters. The height still follows the
  // window, as it does standalone, but allows for what the page puts above the app.
  const hosted = isEmbedded();
  const boxRef = useRef(null);
  const hostedMinHeight = useWindowFill(boxRef, hosted);

  const showHeader = !embed && !hidePanel.includes('header');
  const showFooter = !embed && !hidePanel.includes('footer');

  return (
    <Box
      ref={boxRef}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: hosted ? hostedMinHeight : '100vh',
        maxWidth: 1350,
        mx: 'auto',
        px: embed || hosted ? 0 : { xs: 1, sm: 6 },
        py: embed || hosted ? 0 : 2,
      }}
    >
      {showHeader && <Header />}
      <Box component="main" sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
        {children}
      </Box>
      {showFooter && <Footer />}
    </Box>
  );
}
