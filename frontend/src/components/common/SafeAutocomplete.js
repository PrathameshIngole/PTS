import React, { useEffect, useRef } from 'react';
import { Autocomplete } from '@mui/material';

/**
 * A wrapper for MUI Autocomplete that handles ResizeObserver errors
 * This component addresses the "ResizeObserver loop completed with undelivered notifications" error
 */
const SafeAutocomplete = (props) => {
  const autocompleteRef = useRef(null);

  useEffect(() => {
    // Add a small timeout to allow the component to fully render
    // This helps prevent ResizeObserver errors
    const timer = setTimeout(() => {
      if (autocompleteRef.current) {
        // Force a reflow to ensure proper dimensions are calculated
        autocompleteRef.current.getBoundingClientRect();
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [props.options]);

  return <Autocomplete ref={autocompleteRef} {...props} />;
};

export default SafeAutocomplete; 