/**
 * The signed-in person, top right: an avatar with their initials that opens who they are, in
 * which shop, their account and signing out. Help keeps its own link next to it on wide
 * screens; on a phone it lives in the side menu. Signing out sits last, away from the rest.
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
import { CircleUserIcon, LogOutIcon } from 'lucide-react';
import Link from 'next/link';

import { getInitials } from '../shell.types';

interface UserMenuProps {
  userName: string;
  userEmail: string;
  roleLabel: string;
  shopName: string;
  /** The signed-in person's own account screen. */
  accountHref: string;
  onSignOut: () => void;
  isSigningOut: boolean;
}

export function UserMenu({
  userName,
  userEmail,
  roleLabel,
  shopName,
  accountHref,
  onSignOut,
  isSigningOut,
}: UserMenuProps) {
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
          <Link href={accountHref}>
            <CircleUserIcon />
            Mi cuenta
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onSignOut} disabled={isSigningOut}>
          <LogOutIcon />
          {isSigningOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
