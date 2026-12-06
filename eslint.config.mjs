import nextVitals from "eslint-config-next/core-web-vitals";

const config = [
  {
    ignores: [
      "**/dist/**",
      "**/.next/**",
      "**/node_modules/**"
    ]
  },
  ...nextVitals,
  {
    rules: {
      "react/no-unescaped-entities": "warn",
      "react/jsx-no-comment-textnodes": "warn",
      "@next/next/no-img-element": "warn",
      "react-hooks/exhaustive-deps": "error",
      // New React Compiler checks that arrived with eslint-config-next 16. They flag ~60
      // existing patterns that work today; warnings for now so they can be cleaned up
      // file by file rather than in one risky sweep.
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/error-boundaries": "warn"
    }
  }
];

export default config;
