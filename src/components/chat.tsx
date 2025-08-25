"use client";

import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/components/breadcrumb";
import {Button} from "@/components/button";
import {ScrollArea} from "@/components/scroll-area";
import {
    RiShining2Line,
    RiAttachment2,
    RiMicLine,
    RiLeafLine,
} from "@remixicon/react";
import {ChatMessage} from "@/components/chat-message";
import {useRef, useEffect, useState, useCallback} from "react";
import {useParams} from "react-router-dom";
import {useAuth} from "@clerk/clerk-react";
import ApiClient, {type ConversationDto, type MessageDto} from "akin-sdk";

export default function Chat() {
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const {chatId} = useParams();
    const [messages, setMessages] = useState<MessageDto[]>([])
    const [chat, setChat] = useState<ConversationDto | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [isLoadingOlder, setIsLoadingOlder] = useState(false);

    const {
        userId,
        getToken
    } = useAuth();

    const loadMessages = useCallback(async (page: number, reset = false) => {
        if (isLoading || (!hasMore && page > 1)) return;
        
        setIsLoading(true);
        if (page > 1) setIsLoadingOlder(true);
        
        try {
            const token = await getToken();
            const client = new ApiClient({
                apiKey: import.meta.env.VITE_AKIN_API_READ_ONLY_KEY,
                bearerToken: token!
            });

            const result = await client.chat.getMessages(chatId!, page, 20);
            const newMessages = result?.items || [];
            
            if (reset) {
                setMessages(newMessages);
                setCurrentPage(1);
            } else {
                setMessages(prev => [...newMessages, ...prev]);
            }
            
            setHasMore(newMessages.length === 20);
            
        } catch (error) {
            console.error('Error loading messages:', error);
        } finally {
            setIsLoading(false);
            setIsLoadingOlder(false);
        }
    }, [getToken, isLoading, hasMore, chatId]);

    const loadConversation = useCallback(async () => {
        try {
            const token = await getToken();
            const client = new ApiClient({
                apiKey: import.meta.env.VITE_AKIN_API_READ_ONLY_KEY,
                bearerToken: token!
            });

            const chat = await client.chat.getConversation(chatId!);
            setChat(chat);
        } catch (error) {
            console.error('Error loading conversation:', error);
        }
    }, [getToken, chatId]);

    useEffect(() => {
        if (userId && chatId && chatId !== "new") {
            setMessages([]);
            setCurrentPage(1);
            setHasMore(true);
            loadMessages(1, true);
            loadConversation();
        }
    }, [userId, chatId, loadMessages, loadConversation]);

    const handleScroll = useCallback(() => {
        if (!messagesContainerRef.current || !hasMore || isLoadingOlder) return;

        const { scrollTop } = messagesContainerRef.current;
        if (scrollTop <= 100) {
            const nextPage = currentPage + 1;
            setCurrentPage(nextPage);
            loadMessages(nextPage);
        }
    }, [hasMore, isLoadingOlder, currentPage, loadMessages]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView();
    }, [chatId]);

    const currentChat = chatId && chatId !== "new" ? chat : null;
    const isNewChat = chatId === "new" || !chatId;

    return (
        <ScrollArea
            className="flex-1 [&>div>div]:h-full w-full shadow-md md:rounded-s-[inherit] min-[1024px]:rounded-e-3xl bg-background">
            <div className="h-full flex flex-col px-4 md:px-6 lg:px-8">
                {/* Header */}
                <div
                    className="py-5 bg-background sticky top-0 z-10 before:absolute before:inset-x-0 before:bottom-0 before:h-px before:bg-gradient-to-r before:from-black/[0.06] before:via-black/10 before:to-black/[0.06]">
                    <div className="flex items-center justify-between gap-2">
                        <Breadcrumb>
                            <BreadcrumbList className="sm:gap-1.5">
                                <BreadcrumbItem>
                                    <BreadcrumbLink href="#">Playground</BreadcrumbLink>
                                </BreadcrumbItem>
                                <BreadcrumbSeparator/>
                                <BreadcrumbItem>
                                    <BreadcrumbPage>
                                        {isNewChat ? "New Chat" : currentChat?.title || "Chat"}
                                    </BreadcrumbPage>
                                </BreadcrumbItem>
                            </BreadcrumbList>
                        </Breadcrumb>
                    </div>
                </div>
                {/* Chat */}
                <div className="relative grow">
                    <div 
                        ref={messagesContainerRef}
                        className="max-w-3xl mx-auto mt-6 space-y-6 overflow-y-auto h-full"
                        onScroll={handleScroll}
                    >
                        {isNewChat ? (
                            <div className="text-center my-12">
                                <div className="space-y-4">
                                    <RiShining2Line
                                        className="mx-auto text-muted-foreground/50"
                                        size={48}
                                        aria-hidden="true"
                                    />
                                    <h2 className="text-xl font-semibold text-foreground">Start a new conversation</h2>
                                    <p className="text-muted-foreground">Ask me anything to get started!</p>
                                </div>
                            </div>
                        ) : currentChat ? (
                            <>
                                {isLoadingOlder && (
                                    <div className="text-center py-4">
                                        <div className="text-sm text-muted-foreground">Loading older messages...</div>
                                    </div>
                                )}
                                <div className="text-center my-8">
                                    <div
                                        className="inline-flex items-center bg-white rounded-full border border-black/[0.08] shadow-xs text-xs font-medium py-1 px-3 text-foreground/80">
                                        <RiShining2Line
                                            className="me-1.5 text-muted-foreground/70 -ms-1"
                                            size={14}
                                            aria-hidden="true"
                                        />
                                        Today
                                    </div>
                                </div>
                                {messages.map((message, index) => (
                                    <ChatMessage key={`${message.id}-${index}`} isUser={message.role === 'user'}>
                                        <p style={{whiteSpace: 'pre-wrap'}}>{message.content}</p>
                                    </ChatMessage>
                                ))}
                            </>
                        ) : (
                            <div className="text-center my-12">
                                <div className="space-y-4">
                                    <RiShining2Line
                                        className="mx-auto text-muted-foreground/50"
                                        size={48}
                                        aria-hidden="true"
                                    />
                                    <h2 className="text-xl font-semibold text-foreground">Chat not found</h2>
                                    <p className="text-muted-foreground">The requested chat could not be found.</p>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} aria-hidden="true"/>
                    </div>
                </div>
                {/* Footer */}
                <div className="sticky bottom-0 pt-4 md:pt-8 z-50">
                    <div className="max-w-3xl mx-auto bg-background rounded-[20px] pb-4 md:pb-8">
                        <div
                            className="relative rounded-[20px] border border-transparent bg-muted transition-colors focus-within:bg-muted/50 focus-within:border-input has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50 [&:has(input:is(:disabled))_*]:pointer-events-none">
              <textarea
                  className="flex sm:min-h-[84px] w-full bg-transparent px-4 py-3 text-[15px] leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none [resize:none]"
                  placeholder="Ask me anything..."
                  aria-label="Enter your prompt"
              />
                            {/* Textarea buttons */}
                            <div className="flex items-center justify-between gap-2 p-3">
                                {/* Left buttons */}
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="rounded-full size-8 border-none hover:bg-background hover:shadow-md transition-[box-shadow]"
                                    >
                                        <RiAttachment2
                                            className="text-muted-foreground/70 size-5"
                                            size={20}
                                            aria-hidden="true"
                                        />
                                        <span className="sr-only">Attach</span>
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="rounded-full size-8 border-none hover:bg-background hover:shadow-md transition-[box-shadow]"
                                    >
                                        <RiMicLine
                                            className="text-muted-foreground/70 size-5"
                                            size={20}
                                            aria-hidden="true"
                                        />
                                        <span className="sr-only">Audio</span>
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="rounded-full size-8 border-none hover:bg-background hover:shadow-md transition-[box-shadow]"
                                    >
                                        <RiLeafLine
                                            className="text-muted-foreground/70 size-5"
                                            size={20}
                                            aria-hidden="true"
                                        />
                                        <span className="sr-only">Action</span>
                                    </Button>
                                </div>
                                {/* Right buttons */}
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="rounded-full size-8 border-none hover:bg-background hover:shadow-md transition-[box-shadow]"
                                    >
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            width="16"
                                            height="16"
                                            fill="none"
                                        >
                                            <g clipPath="url(#icon-a)">
                                                <path
                                                    fill="url(#icon-b)"
                                                    d="m8 .333 2.667 5 5 2.667-5 2.667-2.667 5-2.667-5L.333 8l5-2.667L8 .333Z"
                                                />
                                                <path
                                                    stroke="#451A03"
                                                    strokeOpacity=".04"
                                                    d="m8 1.396 2.225 4.173.072.134.134.071L14.604 8l-4.173 2.226-.134.071-.072.134L8 14.604l-2.226-4.173-.071-.134-.134-.072L1.396 8l4.173-2.226.134-.071.071-.134L8 1.396Z"
                                                />
                                            </g>
                                            <defs>
                                                <linearGradient
                                                    id="icon-b"
                                                    x1="8"
                                                    x2="8"
                                                    y1=".333"
                                                    y2="15.667"
                                                    gradientUnits="userSpaceOnUse"
                                                >
                                                    <stop stopColor="#FDE68A"/>
                                                    <stop offset="1" stopColor="#F59E0B"/>
                                                </linearGradient>
                                                <clipPath id="icon-a">
                                                    <path fill="#fff" d="M0 0h16v16H0z"/>
                                                </clipPath>
                                            </defs>
                                        </svg>
                                        <span className="sr-only">Generate</span>
                                    </Button>
                                    <Button className="rounded-full h-8">Ask Bart</Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </ScrollArea>
    );
}
