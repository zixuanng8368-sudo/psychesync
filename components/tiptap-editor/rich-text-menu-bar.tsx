"use client";

import type { Editor } from "@tiptap/react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  Unlink,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

type RichTextMenuBarProps = {
  editor: Editor;
};

export default function RichTextMenuBar({
  editor,
}: Readonly<RichTextMenuBarProps>) {
  const [linkUrl, setLinkUrl] = useState<string>("");

  return (
    <TooltipProvider>
      <div className="flex flex-wrap items-center gap-1 rounded-md border p-2">
        {/* Undo */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={!editor.can().chain().focus().undo().run()}
              onClick={() => {
                editor.chain().focus().undo().run();
              }}
            >
              <Undo2 />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Undo</TooltipContent>
        </Tooltip>

        {/* Redo */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={!editor.can().chain().focus().redo().run()}
              onClick={() => {
                editor.chain().focus().redo().run();
              }}
            >
              <Redo2 />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Redo</TooltipContent>
        </Tooltip>

        <Separator orientation="vertical" className="mx-1 h-6" />

        {/* Bold */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={editor.isActive("bold") ? "secondary" : "ghost"}
              size="icon"
              onClick={() => {
                editor.chain().focus().toggleBold().run();
              }}
            >
              <Bold />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Bold</TooltipContent>
        </Tooltip>

        {/* Italic */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={editor.isActive("italic") ? "secondary" : "ghost"}
              size="icon"
              onClick={() => {
                editor.chain().focus().toggleItalic().run();
              }}
            >
              <Italic />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Italic</TooltipContent>
        </Tooltip>

        {/* Underline */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={editor.isActive("underline") ? "secondary" : "ghost"}
              size="icon"
              onClick={() => {
                editor.chain().focus().toggleUnderline().run();
              }}
            >
              <Underline />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Underline</TooltipContent>
        </Tooltip>

        {/* Strike */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={editor.isActive("strike") ? "secondary" : "ghost"}
              size="icon"
              onClick={() => {
                editor.chain().focus().toggleStrike().run();
              }}
            >
              <Strikethrough />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Strikethrough</TooltipContent>
        </Tooltip>

        {/* Code */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={editor.isActive("code") ? "secondary" : "ghost"}
              size="icon"
              onClick={() => {
                editor.chain().focus().toggleCode().run();
              }}
            >
              <Code />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Inline code</TooltipContent>
        </Tooltip>

        <Separator orientation="vertical" className="mx-1 h-6" />

        {/* Paragraph */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={editor.isActive("paragraph") ? "secondary" : "ghost"}
              size="icon"
              onClick={() => {
                editor.chain().focus().setParagraph().run();
              }}
            >
              <Pilcrow />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Paragraph</TooltipContent>
        </Tooltip>

        {/* H1 */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={
                editor.isActive("heading", { level: 1 }) ? "secondary" : "ghost"
              }
              size="icon"
              onClick={() => {
                editor.chain().focus().toggleHeading({ level: 1 }).run();
              }}
            >
              <Heading1 />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Heading 1</TooltipContent>
        </Tooltip>

        {/* H2 */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={
                editor.isActive("heading", { level: 2 }) ? "secondary" : "ghost"
              }
              size="icon"
              onClick={() => {
                editor.chain().focus().toggleHeading({ level: 2 }).run();
              }}
            >
              <Heading2 />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Heading 2</TooltipContent>
        </Tooltip>

        {/* H3 */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={
                editor.isActive("heading", { level: 3 }) ? "secondary" : "ghost"
              }
              size="icon"
              onClick={() => {
                editor.chain().focus().toggleHeading({ level: 3 }).run();
              }}
            >
              <Heading3 />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Heading 3</TooltipContent>
        </Tooltip>

        {/* H4 */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={
                editor.isActive("heading", { level: 4 }) ? "secondary" : "ghost"
              }
              size="icon"
              onClick={() => {
                editor.chain().focus().toggleHeading({ level: 4 }).run();
              }}
            >
              <Heading4 />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Heading 4</TooltipContent>
        </Tooltip>

        <Separator orientation="vertical" className="mx-1 h-6" />

        {/* Bullet List */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={editor.isActive("bulletList") ? "secondary" : "ghost"}
              size="icon"
              onClick={() => {
                editor.chain().focus().toggleBulletList().run();
              }}
            >
              <List />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Bullet list</TooltipContent>
        </Tooltip>

        {/* Ordered List */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={editor.isActive("orderedList") ? "secondary" : "ghost"}
              size="icon"
              onClick={() => {
                editor.chain().focus().toggleOrderedList().run();
              }}
            >
              <ListOrdered />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Numbered list</TooltipContent>
        </Tooltip>

        {/* Blockquote */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={editor.isActive("blockquote") ? "secondary" : "ghost"}
              size="icon"
              onClick={() => {
                editor.chain().focus().toggleBlockquote().run();
              }}
            >
              <Quote />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Blockquote</TooltipContent>
        </Tooltip>

        {/* Horizontal Rule */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => {
                editor.chain().focus().setHorizontalRule().run();
              }}
            >
              <Minus />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Horizontal rule</TooltipContent>
        </Tooltip>

        <Separator orientation="vertical" className="mx-1 h-6" />

        {/* Align Left */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={
                editor.isActive({ textAlign: "left" }) ? "secondary" : "ghost"
              }
              size="icon"
              onClick={() => {
                editor.chain().focus().setTextAlign("left").run();
              }}
            >
              <AlignLeft />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Align left</TooltipContent>
        </Tooltip>

        {/* Align Center */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={
                editor.isActive({ textAlign: "center" }) ? "secondary" : "ghost"
              }
              size="icon"
              onClick={() => {
                editor.chain().focus().setTextAlign("center").run();
              }}
            >
              <AlignCenter />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Align center</TooltipContent>
        </Tooltip>

        {/* Align Right */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={
                editor.isActive({ textAlign: "right" }) ? "secondary" : "ghost"
              }
              size="icon"
              onClick={() => {
                editor.chain().focus().setTextAlign("right").run();
              }}
            >
              <AlignRight />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Align right</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={
                editor.isActive({ textAlign: "justify" }) ? "secondary" : "ghost"
              }
              size="icon"
              onClick={() => {
                editor.chain().focus().setTextAlign("justify").run();
              }}
            >
              <AlignJustify />
            </Button>
          </TooltipTrigger>

          <TooltipContent>Align right</TooltipContent>
        </Tooltip>

        <Separator orientation="vertical" className="mx-1 h-6" />

        {/* Link */}
        <Popover>
          <Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant={editor.isActive("link") ? "secondary" : "ghost"}
                  size="icon"
                  onClick={() => {
                    setLinkUrl(editor.getAttributes("link").href ?? "");
                  }}
                >
                  <LinkIcon />
                </Button>
              </PopoverTrigger>
            </TooltipTrigger>

            <TooltipContent>Link</TooltipContent>
          </Tooltip>

          <PopoverContent className="w-80" align="end">
            <div className="space-y-3">
              <div>
                <h4 className="font-medium">Insert Link</h4>
                <p className="text-sm text-muted-foreground">
                  Enter a URL for the selected text.
                </p>
              </div>

              <input
                value={linkUrl}
                onChange={(event) => {
                  setLinkUrl(event.target.value);
                }}
                placeholder="https://example.com"
                className="
                    w-full
                    rounded-md
                    border
                    border-input
                    bg-background
                    px-3
                    py-2
                    text-sm
                    outline-none
                    focus:ring-2
                    focus:ring-primary
              "
              />

              <div className="flex gap-2">
                <Button
                  type="button"
                  className="flex-1"
                  onClick={() => {
                    const url = linkUrl.trim();

                    if (!url) {
                      return;
                    }

                    editor
                      .chain()
                      .focus()
                      .setLink({
                        href: url,
                      })
                      .run();
                  }}
                >
                  Apply
                </Button>

                {editor.isActive("link") && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    title="Remove link"
                    onClick={() => {
                      editor.chain().focus().unsetLink().run();
                      setLinkUrl("");
                    }}
                  >
                    <Unlink />
                  </Button>
                )}
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </TooltipProvider>
  );
}
