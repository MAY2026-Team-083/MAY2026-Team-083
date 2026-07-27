/* Re‑export UI building blocks for the application.
 *
 * Existing core components (dev):
 *   - Card
 *   - Badge
 *   - Button
 *
 * New components added by the profile‑notifications‑ui feature:
 *   - Avatar
 *   - Input
 *   - Dropdown
 *
 * All components are exported from their individual files, allowing any
 * consumer to import them via:
 *   import { Card, Badge, Button, Avatar, Input, Dropdown } from "@/components/ui";
 */
export * from "./Card";
export * from "./Badge";
export * from "./Button";
export * from "./Avatar";
export * from "./Input";
export * from "./Dropdown";
export * from "./Select";