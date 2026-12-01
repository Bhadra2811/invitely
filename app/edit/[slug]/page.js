import Editor from '@/components/Editor';
import { checkToken } from '@/lib/store';
import { withDefaults } from '@/lib/defaults';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Edit invitation', robots: { index: false, follow: false } };

export default async function EditPage({ params, searchParams }) {
  const { slug } = await params;
  const { token } = await searchParams;
  let row;
  try {
    row = await checkToken(slug, typeof token === 'string' ? token : '');
  } catch (e) {
    return (
      <main className="msg-page">
        <h1>Setup problem</h1>
        <p>{e.message}</p>
        <a className="btn" href="/">Go home</a>
      </main>
    );
  }

  if (!row) {
    return (
      <main className="msg-page">
        <h1>This edit link isn’t valid</h1>
        <p>Check that you copied the full private edit link, including the part after <code>?token=</code>.</p>
        <a className="btn" href="/">Go home</a>
      </main>
    );
  }

  return <Editor slug={row.slug} token={row.edit_token} initial={withDefaults(row.data)} ownerEmail={row.owner_email || ''} />;
}
