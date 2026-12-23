import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = [
  ...nextCoreWebVitals,
  {
    rules: {
      // React 19 Compiler-only rules (project uses React 18 without React Compiler)
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/refs": "off",
      "react-hooks/immutability": "off",
      "react-hooks/static-components": "off",
      // Hard navigation after sign-out intentionally resets client auth/Redux state
      "@next/next/no-location-assign-relative-destination": "off",
    },
  },
];

export default eslintConfig;
