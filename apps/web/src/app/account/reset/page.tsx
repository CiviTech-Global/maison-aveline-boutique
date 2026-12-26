import type { Metadata } from 'next';
import { ResetPassword } from '@/components/account';
export const metadata: Metadata = { title: 'Choose a new password', robots: { index: false } };
export default () => <div className="light sheetpage"><div className="wrap pagehead"><h1 className="t1">Choose a new password</h1></div><ResetPassword /></div>;
