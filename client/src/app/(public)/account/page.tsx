import { redirect } from "next/navigation";
import { AccountView } from "@/components/account/AccountView";
import { auth } from "@/lib/auth/auth";
import * as shipmentRequestRepository from "@/repositories/shipmentRequestRepository";
import * as userRepository from "@/repositories/userRepository";

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user?.email) {
    redirect("/signin");
  }

  const user = await userRepository.findByEmail(session.user.email);
  if (!user) {
    redirect("/signin");
  }

  const imports = await shipmentRequestRepository.findForUser(user.id);

  return (
    <AccountView
      imports={imports.map((r) => ({
        id: r.id,
        reference: r.reference,
        title: r.title,
        status: r.status,
        createdAt: r.createdAt,
      }))}
      name={user.name}
      email={user.email}
      role={user.role}
      accountStatus={user.accountStatus}
      image={user.image}
      createdAt={user.createdAt}
      hasPassword={Boolean(user.passwordHash)}
    />
  );
}
