// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";

/**
 * Page-level enter/exit animation. Wrapped around the route's Outlet inside
 * AnimatePresence (see MainLayout) — keyed by pathname so each route change
 * runs the exit + enter cycle.
 */
const variants = {
  initial: { opacity: 0, y: 20, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -20, filter: "blur(4px)" },
};

export default function PageTransition({ children }) {
  return (
    <motion.div
      variants={variants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      {children}
    </motion.div>
  );
}
