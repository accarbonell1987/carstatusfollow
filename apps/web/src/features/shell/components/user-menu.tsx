/**
 * The signed-in person, top right: an avatar with their initials that opens who they are, in
 * which shop and their account. Help keeps its own link next to it on wide screens; on a
 * phone it lives in the side menu. The account and signing out belong to the core-platform
 * hub, so "Mi cuenta" opens the hub's profile in the whole window, not in this frame.
 */
import {
  Avatar,
  AvatarFallback,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@core/ui';
import { CircleUserIcon } from 'lucide-react';

import { getInitials } from '../shell.types';

interface UserMenuProps {
  userName: string;
  userEmail: string;
  roleLabel: string;
  shopName: string;
  /** The signed-in person's own account screen, in the hub. */
  accountHref: string;
}

export function UserMenu({ userName, userEmail, roleLabel, shopName, accountHref }: UserMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="gap-2 px-1.5"
          aria-label={`Menú de ${userName}`}
        >
          <Avatar className="h-7 w-7">
            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-medium">
              {getInitials(userName)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-32 truncate xl:inline">{userName}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex flex-col gap-0.5 font-normal">
          <span className="truncate font-medium">{userName}</span>
          <span className="text-muted-foreground truncate text-xs">{userEmail}</span>
          <span className="text-muted-foreground truncate text-xs">
            {roleLabel} · {shopName}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <a href={accountHref} target="_top">
            <CircleUserIcon />
            Mi cuenta
          </a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
