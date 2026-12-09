import { RefObject, useEffect, useState } from 'react';

const useMeasure = ({ ref }: { ref: RefObject<null> }) => {
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const rect = entry.target.getBoundingClientRect();

        setSize({ width: rect.width, height: rect.height });
      }
    });

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, [ref]);

  return size;
};

export default useMeasure;
