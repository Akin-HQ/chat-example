import {SignedIn, SignedOut, SignInButton, UserButton} from "@clerk/clerk-react";
import {Receipt} from "lucide-react";
import Billing from "@/components/billing.tsx";

export default function UserDropdown() {
    return (
        <>
            <SignedOut>
                <SignInButton/>
            </SignedOut>
            <SignedIn>
                <UserButton>
                    <UserButton.UserProfilePage label="Billing" labelIcon={<Receipt size={16}/>} url="billing">
                        <Billing/>
                    </UserButton.UserProfilePage>
                </UserButton>
            </SignedIn>
        </>
    );
}
