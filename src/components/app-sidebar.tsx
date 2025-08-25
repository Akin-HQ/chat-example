import * as React from "react";

import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/components/sidebar";
import {
    RiChat1Line,
} from "@remixicon/react";
import {useCallback, useEffect, useMemo, useState} from "react";
import {Link, useLocation} from "react-router-dom";
import {useAuth} from "@clerk/clerk-react";
import ApiClient, {type ConversationDto} from "akin-sdk";


export function AppSidebar({...props}: React.ComponentProps<typeof Sidebar>) {
    const location = useLocation();
    const {pathname} = location;

    const [chats, setChats] = useState<ConversationDto[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const scrollRef = React.useRef<HTMLDivElement>(null);
    
    const data = useMemo(() => {
        return {
            navMain: [
                {
                    title: "Chats",
                    url: "#",
                    items: [
                        {
                            title: "New Chat",
                            url: "/chat/new",
                            icon: RiChat1Line
                        },
                        ...chats.map((x) => ({
                            title: x.title,
                            url: `/chat/${x.id}`,
                            icon: undefined
                        }))
                    ],
                },
            ]
        }
    }, [chats]);

    const {
        userId,
        getToken
    } = useAuth();

    const loadConversations = useCallback(async (page: number, reset = false) => {
        if (isLoading || (!hasMore && page > 1)) return;
        
        setIsLoading(true);
        try {
            const token = await getToken();
            const client = new ApiClient({
                apiKey: import.meta.env.VITE_AKIN_API_READ_ONLY_KEY,
                bearerToken: token!
            });

            const result = await client.chat.getConversations(page, 20);
            const newChats = result?.items ?? [];
            
            if (reset) {
                setChats(newChats);
                setCurrentPage(1);
            } else {
                setChats(prev => [...prev, ...newChats]);
            }
            
            setHasMore(newChats.length === 20);
            
        } catch (error) {
            console.error('Error loading conversations:', error);
        } finally {
            setIsLoading(false);
        }
    }, [getToken, isLoading, hasMore]);

    useEffect(() => {
        if (userId) {
            loadConversations(1, true);
        }
    }, [userId, loadConversations]);

    const handleScroll = useCallback(() => {
        if (!scrollRef.current || !hasMore || isLoading) return;

        const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
        if (scrollHeight - scrollTop <= clientHeight + 100) {
            const nextPage = currentPage + 1;
            setCurrentPage(nextPage);
            loadConversations(nextPage);
        }
    }, [hasMore, isLoading, currentPage, loadConversations]);


    return (
        <Sidebar {...props} className="dark !border-none">
            <SidebarContent>
                {/* We only show the first parent group */}
                <SidebarGroup>
                    <SidebarGroupLabel className="uppercase text-sidebar-foreground/50">
                        {data.navMain[0]?.title}
                    </SidebarGroupLabel>
                    <SidebarGroupContent className="px-2">
                        <div 
                            ref={scrollRef} 
                            className="overflow-y-auto max-h-[calc(100vh-120px)]"
                            onScroll={handleScroll}
                        >
                            <SidebarMenu>
                                {data.navMain[0]?.items.map((item) => (
                                    <SidebarMenuItem key={item.title}>
                                        <SidebarMenuButton
                                            asChild
                                            className="group/menu-button font-medium gap-3 h-9 rounded-md data-[active=true]:hover:bg-transparent data-[active=true]:bg-gradient-to-b data-[active=true]:from-sidebar-primary data-[active=true]:to-sidebar-primary/70 data-[active=true]:shadow-[0_1px_2px_0_rgb(0_0_0/.05),inset_0_1px_0_0_rgb(255_255_255/.12)] [&>svg]:size-auto"
                                            isActive={item.url === pathname}
                                        >
                                            <Link to={item.url}>
                                                {item.icon && (
                                                    <item.icon
                                                        className="text-sidebar-foreground/50 group-data-[active=true]/menu-button:text-sidebar-foreground"
                                                        size={22}
                                                        aria-hidden="true"
                                                    />
                                                )}
                                                <span>{item.title}</span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                ))}
                                {isLoading && (
                                    <SidebarMenuItem>
                                        <div className="p-3 text-center text-sm text-muted-foreground">
                                            Loading...
                                        </div>
                                    </SidebarMenuItem>
                                )}
                            </SidebarMenu>
                        </div>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>
        </Sidebar>
    );
}
