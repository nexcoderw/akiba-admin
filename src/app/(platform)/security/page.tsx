import { PasswordChange } from "@/components/auth/password-change";
import { PageHeader } from "@/components/shared/page-header";

export const metadata = { title: "Security & MFA · Akiba" };

export default function SecurityPage() {
  return (
    <>
      <PageHeader
        title="Security & MFA"
        description="Manage the credentials for your platform account."
      />
      <PasswordChange />
    </>
  );
}
