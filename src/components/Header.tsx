"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Separator } from "~/components/ui/separator";
import EditProfileModal from "./modals/EditProfileModal";
import { ArrowLeft, SquareArrowRightExit } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { usePathname, useParams } from "next/navigation";
import { api } from "~/trpc/react";
import { Skeleton } from "~/components/ui/skeleton";

export default function Header() {
  const [modalOpen, setModalOpen] = useState(false);

  const boards = api.board.getAll.useQuery().data;

  const pathname = usePathname();
  const params = useParams();
  const boardPath = pathname.startsWith("/board/");
  const boardName = boards?.find((board) => board.id === params.id)?.name;

  const { data: session, status } = useSession();
  const isLoading = status === "loading";
  const userName = session?.user?.name;
  const nameParts = userName?.split(" ") ?? [];
  const initials =
    nameParts.length >= 2
      ? (nameParts[0]?.[0] ?? "") + (nameParts[nameParts.length - 1]?.[0] ?? "")
      : (nameParts[0]?.[0] ?? "");

  return (
    <header className="bg-background flex items-center justify-between gap-4 py-4 px-5 md:px-6 shadow-sm">
      <Link
        href="/"
        className="font-rubik font-bold text-2xl text-accent hover:text-accent-hover transition-all tracking-tight"
      >
        TaskFlow
      </Link>
      {boardPath && (
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/"
            className="hover:scale-120 transition-all cursor-pointer"
          >
            <ArrowLeft className="scale-90" />
          </Link>
          <span className="truncate font-inter font-semibold text-lg text-accent tracking-tight">
            {boardName}
          </span>
        </div>
      )}
      <div className="flex items-center gap-4">
        {isLoading ? (
          <Skeleton className="h-4 w-24" />
        ) : (
          <span className="hidden sm:inline font-inter font-base text-sm tracking-tight">
            {userName}
          </span>
        )}
        <Separator orientation="vertical" className="hidden h-8 sm:block" />
        <span className="flex items-center gap-3">
          <DropdownMenu>
            <DropdownMenuTrigger>
              {isLoading ? (
                <Skeleton className="h-8 w-8 rounded-full bg-accent-light" />
              ) : (
                <span className="bg-accent-light hover:bg-accent hover:text-white px-1.5 py-1.5 rounded-full text-center text-accent transition-all cursor-pointer">
                  {initials}
                </span>
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem
                className="font-inter font-base text-sm text-primary flex justify-center items-center focus:bg-accent-light focus:text-primary py-2 cursor-pointer"
                onClick={() => {
                  setModalOpen(true);
                }}
              >
                Profile
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => signOut({ callbackUrl: "/" })}
                className="w-full flex items-center justify-between gap-2 font-inter font-light text-xs focus:bg-accent-light focus:text-primary"
              >
                Logout
                <SquareArrowRightExit className="scale-90 text-primary-secondar transition-all" />
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </span>
        {modalOpen && (
          <EditProfileModal isOpen={modalOpen} onOpenChange={setModalOpen} />
        )}
      </div>
    </header>
  );
}
