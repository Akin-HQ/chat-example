"use client";

import { useIsMobile } from "@/hooks/use-mobile";
import { RiQuillPenAiLine, RiSettingsLine } from "@remixicon/react";
import { Label } from "@/components/label";
import { Button } from "@/components/button";
import { Sheet, SheetTitle, SheetContent } from "@/components/sheet";
import * as React from "react";
import { ScrollArea } from "@/components/scroll-area";

export type ChatSettings = {
  conversationTitle?: string;
  systemPromptId?: string;
  promptVariables?: Record<string, string>;
  aiConfigId?: string;
};

type SettingsPanelContext = {
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  togglePanel: () => void;
  settings: ChatSettings;
  updateSetting: <K extends keyof ChatSettings>(key: K, value: ChatSettings[K]) => void;
};

const SettingsPanelContext = React.createContext<SettingsPanelContext | null>(
  null,
);

function useSettingsPanel() {
  const context = React.useContext(SettingsPanelContext);
  if (!context) {
    throw new Error(
      "useSettingsPanel must be used within a SettingsPanelProvider.",
    );
  }
  return context;
}

const defaultSettings: ChatSettings = {
  conversationTitle: "My chat title",
  promptVariables: {},
  systemPromptId: "",
  aiConfigId: ""
};

const SettingsPanelProvider = ({ children }: { children: React.ReactNode }) => {
  const isMobile = useIsMobile(1024);
  const [openMobile, setOpenMobile] = React.useState(false);
  const [settings, setSettings] = React.useState<ChatSettings>(defaultSettings);

  // Helper to toggle the sidebar.
  const togglePanel = React.useCallback(() => {
    return isMobile && setOpenMobile((open) => !open);
  }, [isMobile, setOpenMobile]);

  const updateSetting = React.useCallback(<K extends keyof ChatSettings>(
    key: K,
    value: ChatSettings[K]
  ) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  }, []);

  const contextValue = React.useMemo<SettingsPanelContext>(
    () => ({
      isMobile,
      openMobile,
      setOpenMobile,
      togglePanel,
      settings,
      updateSetting,
    }),
    [isMobile, openMobile, setOpenMobile, togglePanel, settings, updateSetting],
  );

  return (
    <SettingsPanelContext.Provider value={contextValue}>
      {children}
    </SettingsPanelContext.Provider>
  );
};
SettingsPanelProvider.displayName = "SettingsPanelProvider";

const SettingsPanelContent = () => {
  const id = React.useId();
  const { settings, updateSetting } = useSettingsPanel();

  return (
    <>
      {/* Sidebar header */}
      <div className="py-5">
        <div className="flex items-center gap-2">
          <RiQuillPenAiLine
            className="text-muted-foreground/70"
            size={20}
            aria-hidden="true"
          />
          <h2 className="text-sm font-medium">My preferences</h2>
        </div>
      </div>

      {/* Sidebar content */}
      <div className="-mt-px">
        {/* Content group */}
        <div className="py-5 relative before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-black/[0.06] before:via-black/10 before:to-black/[0.06]">
          <h3 className="text-xs font-medium uppercase text-muted-foreground/80 mb-4">
            Chat presets
          </h3>
          <div className="space-y-3">
            {/* AI Config */}
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={`${id}-ai-config`} className="font-normal">
                AI Config ID
              </Label>
              <input
                id={`${id}-ai-config`}
                type="text"
                value={settings.aiConfigId || ''}
                onChange={(e) => updateSetting('aiConfigId', e.target.value)}
                className="bg-background w-auto max-w-full h-7 py-1 px-2 border rounded text-sm"
                placeholder="Enter AI config ID"
              />
            </div>

            {/* System Prompt */}
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={`${id}-system-prompt`} className="font-normal">
                System Prompt ID
              </Label>
              <input
                id={`${id}-system-prompt`}
                type="text"
                value={settings.systemPromptId || ''}
                onChange={(e) => updateSetting('systemPromptId', e.target.value)}
                className="bg-background w-auto max-w-full h-7 py-1 px-2 border rounded text-sm"
                placeholder="Enter system prompt ID"
              />
            </div>

            {/* Conversation Title */}
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={`${id}-conversation-title`} className="font-normal">
                Conversation Title
              </Label>
              <input
                id={`${id}-conversation-title`}
                type="text"
                value={settings.conversationTitle || ''}
                onChange={(e) => updateSetting('conversationTitle', e.target.value)}
                className="bg-background w-auto max-w-full h-7 py-1 px-2 border rounded text-sm"
                placeholder="Enter title"
              />
            </div>
          </div>
        </div>

        {/* Content group */}
        <div className="py-5 relative before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-black/[0.06] before:via-black/10 before:to-black/[0.06]">
          <h3 className="text-xs font-medium uppercase text-muted-foreground/80 mb-4">
            Prompt Variables
          </h3>
          <div className="space-y-3">
            {Object.entries(settings.promptVariables || {}).map(([key, value], index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  type="text"
                  value={key}
                  onChange={(e) => {
                    const newVariables = { ...settings.promptVariables };
                    delete newVariables[key];
                    newVariables[e.target.value] = value;
                    updateSetting('promptVariables', newVariables);
                  }}
                  className="bg-background flex-1 h-7 py-1 px-2 border rounded text-sm"
                  placeholder="Key"
                />
                <input
                  type="text"
                  value={value}
                  onChange={(e) => {
                    const newVariables = { ...settings.promptVariables };
                    newVariables[key] = e.target.value;
                    updateSetting('promptVariables', newVariables);
                  }}
                  className="bg-background flex-1 h-7 py-1 px-2 border rounded text-sm"
                  placeholder="Value"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const newVariables = { ...settings.promptVariables };
                    delete newVariables[key];
                    updateSetting('promptVariables', newVariables);
                  }}
                  className="h-7 px-2 text-red-500 hover:text-red-700"
                >
                  ×
                </Button>
              </div>
            ))}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const newVariables = { ...settings.promptVariables };
                newVariables[''] = '';
                updateSetting('promptVariables', newVariables);
              }}
              className="h-7 text-sm"
            >
              + Add Variable
            </Button>
          </div>
        </div>
      </div>
    </>
  );
};
SettingsPanelContent.displayName = "SettingsPanelContent";

const SettingsPanel = () => {
  const { isMobile, openMobile, setOpenMobile } = useSettingsPanel();

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetContent className="w-72 px-4 md:px-6 py-0 bg-[hsl(240_5%_92.16%)] [&>button]:hidden">
          <SheetTitle className="hidden">Settings</SheetTitle>
          <div className="flex h-full w-full flex-col">
            <SettingsPanelContent />
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <ScrollArea>
      <div className="w-[400px] px-4 md:px-6">
        <SettingsPanelContent />
      </div>
    </ScrollArea>
  );
};
SettingsPanel.displayName = "SettingsPanel";

const SettingsPanelTrigger = ({
  onClick,
}: {
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
}) => {
  const { isMobile, togglePanel } = useSettingsPanel();

  if (!isMobile) {
    return null;
  }

  return (
    <Button
      variant="ghost"
      className="px-2"
      onClick={(event) => {
        onClick?.(event);
        togglePanel();
      }}
    >
      <RiSettingsLine
        className="text-muted-foreground sm:text-muted-foreground/70 size-5"
        size={20}
        aria-hidden="true"
      />
      <span className="max-sm:sr-only">Settings</span>
    </Button>
  );
};
SettingsPanelTrigger.displayName = "SettingsPanelTrigger";

export {
  SettingsPanel,
  SettingsPanelProvider,
  SettingsPanelTrigger,
  useSettingsPanel,
};
