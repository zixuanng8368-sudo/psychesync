"use client";

import Link from "next/link";
import { Folder, ChevronDown, Plus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { CaseItem } from "@/type/case";
import { NewCaseDialog } from "./new-case-dialog";

interface CaseSwitcherProps {
  clientId: string;
  clientName?: string;
  currentCaseId: string;
  cases: CaseItem[];
}

export function CaseSwitcher({
  clientId,
  clientName,
  currentCaseId,
  cases,
}: Readonly<CaseSwitcherProps>) {
  const currentCase = cases.find((c) => c.id === currentCaseId);

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2 text-xs font-medium">
            <Folder className="h-3.5 w-3.5 text-primary" />
            <span className="max-w-[180px] sm:max-w-[240px] truncate">
              {currentCase?.case_title || "Switch Case"}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[300px]">
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            Client Cases ({cases.length})
          </DropdownMenuLabel>
          <DropdownMenuSeparator />

          <div className="max-h-[240px] overflow-y-auto">
            {cases.map((c) => {
              const isSelected = c.id === currentCaseId;
              return (
                <DropdownMenuItem key={c.id} asChild>
                  <Link
                    href={`/dashboard/client/${clientId}/case/${c.id}`}
                    className={`flex items-center justify-between gap-2 cursor-pointer text-xs ${
                      isSelected ? "font-semibold bg-muted" : ""
                    }`}
                  >
                    <span className="truncate">{c.case_title}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded font-medium shrink-0 ${
                        c.case_status === "OPEN"
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                          : "bg-zinc-500/10 text-zinc-600"
                      }`}
                    >
                      {c.case_status}
                    </span>
                  </Link>
                </DropdownMenuItem>
              );
            })}
          </div>

          <DropdownMenuSeparator />
          <div className="p-1">
            <NewCaseDialog
              clientId={clientId}
              clientName={clientName}
              trigger={
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start gap-1.5 text-xs h-8 text-primary"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Start New Case</span>
                </Button>
              }
            />
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
