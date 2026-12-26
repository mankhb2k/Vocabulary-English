import { useEffect, useState } from 'react';

// From this width the panel sits beside the content and starts open.
const dockedSidebarQuery = '(min-width: 1024px)';

export function useSidebarOpen() {
  const [docked, setDocked] = useState(() => window.matchMedia(dockedSidebarQuery).matches);
  const [open, setOpen] = useState(docked);

  useEffect(() => {
    const media = window.matchMedia(dockedSidebarQuery);
    const syncToViewport = (event) => {
      setDocked(event.matches);
      setOpen(event.matches);
    };
    media.addEventListener('change', syncToViewport);
    return () => media.removeEventListener('change', syncToViewport);
  }, []);

  return [open, setOpen, docked];
}
