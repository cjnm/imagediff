import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function ManagePage() {
    const [sites, setSites] = useState([]);
    const [newSite, setNewSite] = useState({ name: '', baseUrl: '' });
    const [newPage, setNewPage] = useState({ siteId: '', path: '' });
    const [editingSite, setEditingSite] = useState(null);
    const [editingPage, setEditingPage] = useState(null);
    const [loading, setLoading] = useState(false);
    const [testingStates, setTestingStates] = useState({});

    async function fetchSites() {
        const res = await fetch('/api/sites');
        const data = await res.json();
        setSites(data.sites);
    }

    async function addSite(e) {
        e.preventDefault();
        if (!newSite.name || !newSite.baseUrl) return;

        setLoading(true);
        try {
            const res = await fetch('/api/sites', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newSite)
            });

            if (res.ok) {
                setNewSite({ name: '', baseUrl: '' });
                await fetchSites();
            } else {
                const error = await res.json();
                alert(error.error);
            }
        } catch (error) {
            alert('Error adding site');
        }
        setLoading(false);
    }

    async function updateSite(e) {
        e.preventDefault();
        if (!editingSite.name || !editingSite.baseUrl) return;

        setLoading(true);
        try {
            const res = await fetch('/api/sites', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(editingSite)
            });

            if (res.ok) {
                setEditingSite(null);
                await fetchSites();
            } else {
                const error = await res.json();
                alert(error.error);
            }
        } catch (error) {
            alert('Error updating site');
        }
        setLoading(false);
    }

    async function deleteSite(siteId) {
        if (!confirm('Delete this site and all its pages?')) return;

        try {
            await fetch(`/api/sites?id=${siteId}`, { method: 'DELETE' });
            await fetchSites();
        } catch (error) {
            alert('Error deleting site');
        }
    }

    async function addPage(e) {
        e.preventDefault();
        if (!newPage.siteId || !newPage.path) return;

        setLoading(true);
        try {
            const res = await fetch('/api/pages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newPage)
            });

            if (res.ok) {
                setNewPage({ siteId: '', path: '' });
                await fetchSites();
            } else {
                const error = await res.json();
                alert(error.error);
            }
        } catch (error) {
            alert('Error adding page');
        }
        setLoading(false);
    }

    async function updatePage(e) {
        e.preventDefault();
        if (!editingPage.path) return;

        setLoading(true);
        try {
            const res = await fetch('/api/pages', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(editingPage)
            });

            if (res.ok) {
                setEditingPage(null);
                await fetchSites();
            } else {
                const error = await res.json();
                alert(error.error);
            }
        } catch (error) {
            alert('Error updating page');
        }
        setLoading(false);
    }

    async function deletePage(pageId) {
        if (!confirm('Delete this page?')) return;

        try {
            await fetch(`/api/pages?id=${pageId}`, { method: 'DELETE' });
            await fetchSites();
        } catch (error) {
            alert('Error deleting page');
        }
    }

    async function testSite(siteId) {
        setTestingStates(prev => ({ ...prev, [siteId]: true }));
        try {
            const res = await fetch('/api/test-site', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ siteId })
            });

            if (res.ok) {
                const data = await res.json();
                alert(`Test completed! Results: ${data.results.length} pages tested`);
            } else {
                const error = await res.json();
                alert(error.error);
            }
        } catch (error) {
            alert('Error testing site');
        }
        setTestingStates(prev => ({ ...prev, [siteId]: false }));
    }

    useEffect(() => {
        fetchSites();
    }, []);

    return (
        <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto' }}>
            <div style={{ marginBottom: '20px' }}>
                <Link href="/" style={{ color: '#0070f3', textDecoration: 'none' }}>
                    ← Back to Dashboard
                </Link>
            </div>

            <h1>Manage Sites & Pages</h1>

            {/* Add/Edit Site Form */}
            <div style={{ marginBottom: '30px', padding: '20px', border: '1px solid #ddd', borderRadius: '8px' }}>
                <h2>{editingSite ? 'Edit Site' : 'Add New Site'}</h2>
                <form onSubmit={editingSite ? updateSite : addSite} style={{ display: 'flex', gap: '10px', alignItems: 'end', flexWrap: 'wrap' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '5px' }}>Site Name:</label>
                        <input
                            type="text"
                            value={editingSite ? editingSite.name : newSite.name}
                            onChange={(e) => editingSite
                                ? setEditingSite({ ...editingSite, name: e.target.value })
                                : setNewSite({ ...newSite, name: e.target.value })
                            }
                            placeholder="e.g., mysite"
                            style={{ padding: '8px', border: '1px solid #ccc', borderRadius: '4px' }}
                        />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '5px' }}>Base URL:</label>
                        <input
                            type="url"
                            value={editingSite ? editingSite.baseUrl : newSite.baseUrl}
                            onChange={(e) => editingSite
                                ? setEditingSite({ ...editingSite, baseUrl: e.target.value })
                                : setNewSite({ ...newSite, baseUrl: e.target.value })
                            }
                            placeholder="https://example.com"
                            style={{ padding: '8px', border: '1px solid #ccc', borderRadius: '4px', width: '250px' }}
                        />
                        <small style={{ display: 'block', color: '#666', marginTop: '2px' }}>
                            Must include http:// or https://
                        </small>
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            padding: '8px 16px',
                            backgroundColor: editingSite ? '#ffc107' : '#0070f3',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                        }}
                    >
                        {editingSite ? 'Update Site' : 'Add Site'}
                    </button>
                    {editingSite && (
                        <button
                            type="button"
                            onClick={() => setEditingSite(null)}
                            style={{
                                padding: '8px 16px',
                                backgroundColor: '#6c757d',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                            }}
                        >
                            Cancel
                        </button>
                    )}
                </form>
            </div>

            {/* Sites List */}
            <div style={{ marginBottom: '30px' }}>
                <h2>Current Sites</h2>
                {sites.length === 0 ? (
                    <p style={{ color: '#666' }}>No sites configured yet.</p>
                ) : (
                    sites.map(site => (
                        <div key={site.id} style={{
                            marginBottom: '20px',
                            padding: '15px',
                            border: '1px solid #ddd',
                            borderRadius: '8px',
                            backgroundColor: '#f9f9f9'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                <h3 style={{ margin: 0 }}>{site.name}</h3>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <button
                                        onClick={() => testSite(site.id)}
                                        disabled={testingStates[site.id]}
                                        style={{
                                            padding: '6px 12px',
                                            backgroundColor: testingStates[site.id] ? '#ccc' : '#17a2b8',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '4px',
                                            cursor: testingStates[site.id] ? 'not-allowed' : 'pointer',
                                            fontSize: '12px'
                                        }}
                                    >
                                        {testingStates[site.id] ? 'Testing...' : 'Test Site'}
                                    </button>
                                    <button
                                        onClick={() => setEditingSite(site)}
                                        style={{
                                            padding: '6px 12px',
                                            backgroundColor: '#ffc107',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '4px',
                                            cursor: 'pointer',
                                            fontSize: '12px'
                                        }}
                                    >
                                        Edit
                                    </button>
                                    <button
                                        onClick={() => deleteSite(site.id)}
                                        style={{
                                            padding: '6px 12px',
                                            backgroundColor: '#dc3545',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '4px',
                                            cursor: 'pointer',
                                            fontSize: '12px'
                                        }}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                            <p style={{ margin: '0 0 10px 0', color: '#666', fontFamily: 'monospace' }}>{site.baseUrl}</p>

                            <div>
                                <strong>Pages ({site.pages.length}):</strong>
                                {site.pages.length === 0 ? (
                                    <span style={{ color: '#666', marginLeft: '10px' }}>No pages added</span>
                                ) : (
                                    <div style={{ marginTop: '10px' }}>
                                        {site.pages.map(page => (
                                            <div key={page.id} style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                marginBottom: '8px',
                                                padding: '8px',
                                                backgroundColor: 'white',
                                                borderRadius: '4px',
                                                border: '1px solid #dee2e6'
                                            }}>
                                                {editingPage && editingPage.id === page.id ? (
                                                    <form onSubmit={updatePage} style={{ display: 'flex', gap: '8px', alignItems: 'center', flex: 1 }}>
                                                        <input
                                                            type="text"
                                                            value={editingPage.path}
                                                            onChange={(e) => setEditingPage({ ...editingPage, path: e.target.value })}
                                                            style={{ padding: '4px', border: '1px solid #ccc', borderRadius: '3px', flex: 1 }}
                                                        />
                                                        <button type="submit" style={{
                                                            padding: '4px 8px',
                                                            backgroundColor: '#28a745',
                                                            color: 'white',
                                                            border: 'none',
                                                            borderRadius: '3px',
                                                            cursor: 'pointer',
                                                            fontSize: '11px'
                                                        }}>
                                                            Save
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditingPage(null)}
                                                            style={{
                                                                padding: '4px 8px',
                                                                backgroundColor: '#6c757d',
                                                                color: 'white',
                                                                border: 'none',
                                                                borderRadius: '3px',
                                                                cursor: 'pointer',
                                                                fontSize: '11px'
                                                            }}
                                                        >
                                                            Cancel
                                                        </button>
                                                    </form>
                                                ) : (
                                                    <>
                                                        <span style={{ fontFamily: 'monospace', flex: 1 }}>{page.path}</span>
                                                        <div style={{ display: 'flex', gap: '4px' }}>
                                                            <button
                                                                onClick={() => setEditingPage(page)}
                                                                style={{
                                                                    padding: '3px 6px',
                                                                    backgroundColor: '#ffc107',
                                                                    color: 'white',
                                                                    border: 'none',
                                                                    borderRadius: '3px',
                                                                    cursor: 'pointer',
                                                                    fontSize: '10px'
                                                                }}
                                                            >
                                                                Edit
                                                            </button>
                                                            <button
                                                                onClick={() => deletePage(page.id)}
                                                                style={{
                                                                    padding: '3px 6px',
                                                                    backgroundColor: '#dc3545',
                                                                    color: 'white',
                                                                    border: 'none',
                                                                    borderRadius: '3px',
                                                                    cursor: 'pointer',
                                                                    fontSize: '10px'
                                                                }}
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Add Page Form */}
            {sites.length > 0 && (
                <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '8px' }}>
                    <h2>Add New Page</h2>
                    <form onSubmit={addPage} style={{ display: 'flex', gap: '10px', alignItems: 'end', flexWrap: 'wrap' }}>
                        <div>
                            <label style={{ display: 'block', marginBottom: '5px' }}>Site:</label>
                            <select
                                value={newPage.siteId}
                                onChange={(e) => setNewPage({ ...newPage, siteId: e.target.value })}
                                style={{ padding: '8px', border: '1px solid #ccc', borderRadius: '4px' }}
                            >
                                <option value="">Select a site</option>
                                {sites.map(site => (
                                    <option key={site.id} value={site.id}>{site.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', marginBottom: '5px' }}>Page Path:</label>
                            <input
                                type="text"
                                value={newPage.path}
                                onChange={(e) => setNewPage({ ...newPage, path: e.target.value })}
                                placeholder="e.g., / or /about or contact"
                                style={{ padding: '8px', border: '1px solid #ccc', borderRadius: '4px' }}
                            />
                            <small style={{ display: 'block', color: '#666', marginTop: '2px' }}>
                                Will be automatically formatted (e.g., "contact" becomes "/contact")
                            </small>
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            style={{
                                padding: '8px 16px',
                                backgroundColor: '#28a745',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                            }}
                        >
                            Add Page
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
}