import { Column, Input, Label, signal } from "@tarve/core";

const unread = signal(3);

<Column gap={6}>
  <Label required>Email</Label>
  <Input type="email" placeholder="you@example.com" />
  <Label><input type="checkbox" defaultChecked /> Send a digest of {unread} unread messages</Label>
</Column>;
