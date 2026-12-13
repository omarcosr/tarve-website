import { signal } from "@tarve/core";

const unread = signal(3);

<form onSubmit={(values) => console.log(values)}>
  <label htmlFor="email">Email</label>
  <input id="email" name="email" required />
  <label><input name="digest" type="checkbox" defaultChecked /> Send a digest of {unread} unread messages</label>
  <p>Please <label>accept <input name="terms" type="checkbox" /></label> the terms before you save.</p>
  <button type="submit">Save</button>
</form>;
