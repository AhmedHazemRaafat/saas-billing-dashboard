import { GdprPanel } from "@/components/settings/gdpr-panel";

export const metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Privacy, data export, and account management
        </p>
      </div>
      <GdprPanel />
    </div>
  );
}
