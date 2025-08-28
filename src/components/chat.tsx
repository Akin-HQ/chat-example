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
import {useParams, useNavigate} from "react-router-dom";
import {useAuth} from "@clerk/clerk-react";
import ApiClient, {type ChatSendRequest, type ConversationDto, type MessageDto} from "akin-sdk";
import {useSettingsPanel} from "@/components/settings-panel";

export default function Chat() {
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const {chatId} = useParams();
    const navigate = useNavigate();
    const [messages, setMessages] = useState<MessageDto[]>([])
    const [chat, setChat] = useState<ConversationDto | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [isLoadingOlder, setIsLoadingOlder] = useState(false);
    const [inputMessage, setInputMessage] = useState("");
    const [isSending, setIsSending] = useState(false);

    const {
        userId,
        getToken
    } = useAuth();

    const { settings } = useSettingsPanel();

    // Helper function to create chat send request with settings
    const createChatSendRequest = useCallback((message: string, conversationId?: string) => {
        return {
            ConversationId: conversationId,
            Message: message,
            AiConfigId: settings.aiConfigId,
            ConversationTitle: settings.conversationTitle,
            SystemPromptId: settings.systemPromptId,
            PromptVariables: settings.promptVariables,
        } as ChatSendRequest;
    }, [settings]);

    const loadMessages = useCallback(async (page: number, reset = false) => {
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
    }, [getToken, chatId]);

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
        } else if (chatId === "new") {
            setMessages([]);
            setChat(null);
            setCurrentPage(1);
            setHasMore(true);
        }
    }, [userId, chatId, loadMessages, loadConversation]);

    const handleScroll = useCallback(() => {
        if (!messagesContainerRef.current || !hasMore || isLoadingOlder || isLoading) return;

        const { scrollTop } = messagesContainerRef.current;
        if (scrollTop <= 100) {
            const nextPage = currentPage + 1;
            setCurrentPage(nextPage);
            loadMessages(nextPage);
        }
    }, [hasMore, isLoadingOlder, isLoading, currentPage, loadMessages]);

    const sendMessage = useCallback(async () => {
        if (!inputMessage.trim() || isSending) return;

        const messageText = inputMessage.trim();
        setInputMessage("");
        setIsSending(true);

        try {
            const token = await getToken();
            const client = new ApiClient({
                apiKey: import.meta.env.VITE_AKIN_API_READ_ONLY_KEY,
                bearerToken: token!
            });

            const userMessage: MessageDto = {
                id: Date.now().toString(),
                role: 'user',
                content: messageText,
                createdAt: new Date().toISOString(),
                model: null,
                tokensUsed: null,
                fileAttachments: null
            };

            setMessages(prev => [...prev, userMessage]);

            const response = await client.chat.send(
                createChatSendRequest(messageText, chatId !== "new" ? chatId : undefined)
            );

            if (response.isSuccess) {
                if (chatId === "new" && response.conversationId) {
                    navigate(`/chat/${response.conversationId}`, { replace: true });
                }

                const aiMessage: MessageDto = {
                    id: (Date.now() + 1).toString(),
                    role: 'assistant',
                    content: response.message || '',
                    createdAt: new Date().toISOString(),
                    model: response.model,
                    tokensUsed: response.tokensUsed,
                    fileAttachments: null
                };

                setMessages(prev => [...prev, aiMessage]);
            } else {
                const errorMessage: MessageDto = {
                    id: (Date.now() + 1).toString(),
                    role: 'assistant',
                    content: `Error: ${response.errorMessage || 'Failed to send message'}`,
                    createdAt: new Date().toISOString(),
                    model: null,
                    tokensUsed: null,
                    fileAttachments: null
                };
                setMessages(prev => [...prev, errorMessage]);
            }

        } catch (error) {
            console.error('Error sending message:', error);
            const errorMessage: MessageDto = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: 'Sorry, there was an error sending your message. Please try again.',
                createdAt: new Date().toISOString(),
                model: null,
                tokensUsed: null,
                fileAttachments: null
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsSending(false);
        }
    }, [inputMessage, isSending, getToken, chatId, navigate]);

    const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    }, [sendMessage]);

    const handleTextareaChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setInputMessage(e.target.value);
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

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
                        {isNewChat && messages.length === 0 ? (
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
                        ) : (currentChat || messages.length > 0) ? (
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
                                {isSending && (
                                    <ChatMessage isUser={false}>
                                        <div className="flex items-center space-x-2">
                                            <div className="flex space-x-1">
                                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
                                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
                                            </div>
                                            <span className="text-sm text-muted-foreground">AI is thinking...</span>
                                        </div>
                                    </ChatMessage>
                                )}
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
                  ref={textareaRef}
                  value={inputMessage}
                  onChange={handleTextareaChange}
                  onKeyDown={handleKeyPress}
                  disabled={isSending}
                  className="flex sm:min-h-[84px] w-full bg-transparent px-4 py-3 text-[15px] leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none [resize:none] disabled:opacity-50"
                  placeholder={isSending ? "Sending..." : "Ask me anything..."}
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
                                        className="rounded-full h-8"
                                        onClick={sendMessage}
                                        disabled={!inputMessage.trim() || isSending}
                                    >
                                        {isSending ? "Sending..." : "Ask Bart"}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </ScrollArea>
    );
}
