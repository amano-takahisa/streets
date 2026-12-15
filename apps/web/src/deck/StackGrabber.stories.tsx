import { Drawer } from "@ark-ui/solid/drawer";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import IconButton from "../ui/IconButton";
import StackGrabber from "./StackGrabber";

const meta = {
  title: "デッキ/重ねたカラムのハンドル",
  component: StackGrabber,
  decorators: [
    (Story) => (
      <div class="relative h-60 w-95 overflow-hidden bg-primary">
        <Drawer.Root
          lazyMount
          unmountOnExit
          defaultOpen
          modal={false}
          trapFocus={false}
          swipeDirection="down"
        >
          <Drawer.Positioner class="absolute inset-0">
            <Drawer.Content class="motion-stack sheet-surface absolute inset-x-0 bottom-0 top-12 flex flex-col overflow-hidden rounded-t-3 border-primary border-t bg-primary outline-none transition-transform duration-180 ease-out">
              <Story />
              <div class="flex items-center justify-between p-3 text-sm">
                見出しの行がここに続く
                <Drawer.CloseTrigger
                  asChild={(trigger) => (
                    <IconButton
                      {...trigger()}
                      size="sm"
                      icon="i-material-symbols:close-rounded"
                      label="閉じる"
                    />
                  )}
                />
              </div>
            </Drawer.Content>
          </Drawer.Positioner>
        </Drawer.Root>
      </div>
    ),
  ],
} satisfies Meta<typeof StackGrabber>;

export default meta;
type Story = StoryObj<typeof meta>;

export const 通常: Story = {};

export const 狭いカラム: Story = {
  parameters: { viewport: { defaultViewport: "column320" } },
};
