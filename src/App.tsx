import {AppSidebar} from "./components/app-sidebar"
import Chat from "./components/chat";
import {SettingsPanel, SettingsPanelProvider} from "./components/settings-panel";
import {SidebarInset, SidebarProvider, SidebarTrigger} from "./components/sidebar"
import UserDropdown from "@/components/user-dropdown.tsx";
import {Routes, Route, useNavigate} from "react-router-dom";
import {useEffect, useState} from "react";
import ApiClient from "akin-sdk";
import {useAuth, UserButton, UserProfile} from "@clerk/clerk-react";
import {LoadingSpinner} from "@/components/loading-spinner.tsx";
import {Receipt} from "lucide-react";
import Billing from "@/components/billing.tsx";

function App() {
    const {userId, getToken} = useAuth()
    const [isLoading, setIsLoading] = useState(true);
    const [isSub, setIsSub] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const checkSubscription = async () => {
            try {
                const token = await getToken();
                const client = new ApiClient({
                    apiKey: import.meta.env.VITE_AKIN_API_READ_ONLY_KEY,
                    bearerToken: token!
                });

                const subscriptionStatus = await client.billing.isSubscribed();

                if (!subscriptionStatus) {
                    navigate("/billing");
                    return;
                }

                setIsSub(subscriptionStatus);
            } catch (error) {
                console.error('Error checking subscription:', error);
            } finally {
                setIsLoading(false);
            }
        };

        if (userId) {
            checkSubscription();
        }
    }, [userId, getToken]);

    return (
        <SidebarProvider>
            <AppSidebar/>
            <SidebarInset className="bg-sidebar group/sidebar-inset">
                <header
                    className="dark flex h-16 shrink-0 items-center gap-2 px-4 md:px-6 lg:px-8 bg-sidebar text-sidebar-foreground relative before:absolute before:inset-y-3 before:-left-px before:w-px before:bg-gradient-to-b before:from-white/5 before:via-white/15 before:to-white/5 before:z-50">
                    <SidebarTrigger className="-ms-2"/>
                    <div className="flex items-center gap-8 ml-auto">
                        <nav className="flex items-center text-sm font-medium max-sm:hidden">
                            <a
                                className="text-sidebar-foreground/50 hover:text-sidebar-foreground/70 transition-colors [&[aria-current]]:text-sidebar-foreground before:content-['/'] before:px-4 before:text-sidebar-foreground/30 first:before:hidden"
                                href="https://app.akin-hq.com"
                            >
                                Dashboard
                            </a>
                            <a
                                className="text-sidebar-foreground/50 hover:text-sidebar-foreground/70 transition-colors [&[aria-current]]:text-sidebar-foreground before:content-['/'] before:px-4 before:text-sidebar-foreground/30 first:before:hidden"
                                href="https://docs.akin-hq.com"
                            >
                                Docs
                            </a>
                        </nav>
                        <UserDropdown/>
                    </div>
                </header>
                {isLoading && (<LoadingSpinner size={"lg"}/>)}
                {!isLoading && !isSub && (
                    <div
                        className="flex h-[calc(100svh-4rem)] bg-[hsl(240_5%_92.16%)] md:rounded-s-3xl md:group-peer-data-[state=collapsed]/sidebar-inset:rounded-s-none transition-all ease-in-out duration-300">

                        <UserProfile path={"/"} appearance={{
                            elements: {
                                rootBox: {
                                    width: "100%",
                                    height: "100%"
                                },
                                cardBox: {
                                    width: "100%",
                                    height: "100%"
                                }
                            }
                        }}>
                            <UserButton.UserProfilePage label="Billing" labelIcon={<Receipt size={16}/>} url="billing">
                                <Billing/>
                            </UserButton.UserProfilePage>
                        </UserProfile>
                    </div>
                )}
                {!isLoading && isSub && (<SettingsPanelProvider>
                    <div
                        className="flex h-[calc(100svh-4rem)] bg-[hsl(240_5%_92.16%)] md:rounded-s-3xl md:group-peer-data-[state=collapsed]/sidebar-inset:rounded-s-none transition-all ease-in-out duration-300">
                        <Routes>
                            <Route path="/" element={<Chat/>}/>
                            <Route path="/chat/:chatId" element={<Chat/>}/>
                            <Route path="/chat/new" element={<Chat/>}/>
                        </Routes>
                        <SettingsPanel/>
                    </div>
                </SettingsPanelProvider>)}
            </SidebarInset>
        </SidebarProvider>
    )
}

export default App
