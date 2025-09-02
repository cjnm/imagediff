import { useEffect, useState } from 'react';
import Link from 'next/link';

// Component to handle image loading with fallback
function ScreenshotImage({ src, alt, width = 150, type = "screenshot" }) {
    const [imageError, setImageError] = useState(false);
    const [imageLoaded, setImageLoaded] = useState(false);

    const handleImageError = () => {
        setImageError(true);
        setImageLoaded(false);
    };

    const handleImageLoad = () => {
        setImageError(false);
        setImageLoaded(true);
    };

    if (imageError) {
        return (
            <div style={{
                width: `${width}px`,
                height: '100px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#f8f9fa',
                border: '1px solid #dee2e6',
                borderRadius: '4px',
                color: '#6c757d',
                fontSize: '12px',
                textAlign: 'center',
                padding: '10px'
            }}>
                {type === 'current' && 'Current screenshot\nnot available'}
                {type === 'previous' && 'Previous screenshot\nnot available'}
                {type === 'diff' && 'Diff image\nnot available'}
                {type === 'screenshot' && 'Screenshot\nnot available'}
            </div>
        );
    }

    return (
        <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: 'inline-block' }}
        >
            <img
                src={src}
                width={width}
                style={{
                    border: '1px solid #dee2e6',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    transition: 'transform 0.2s ease',
                    opacity: imageLoaded ? 1 : 0.7
                }}
                alt={alt}
                onError={handleImageError}
                onLoad={handleImageLoad}
                onMouseOver={(e) => e.target.style.transform = 'scale(1.02)'}
                onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
            />
        </a>
    );
}

export default function Dashboard() {
    const [results, setResults] = useState([]);
    const [sites, setSites] = useState([]);
    const [selectedSite, setSelectedSite] = useState('');
    const [loading, setLoading] = useState(false);
    const [testingStates, setTestingStates] = useState({});
    const [viewMode, setViewMode] = useState('all'); // 'all' or 'site'
    const [filter, setFilter] = useState('all'); // 'all', 'changes', 'clean'

    async function fetchSites() {
        try {
            const res = await fetch('/api/sites');
            const data = await res.json();
            setSites(data.sites);
        } catch (error) {
            console.log('Error fetching sites');
        }
    }

    async function fetchResults() {
        setLoading(true);
        try {
            const res = await fetch('/api/run-tests');
            const data = await res.json();
            setResults(data.results);
            setViewMode('all');
        } catch (error) {
            alert('Error running tests');
        }
        setLoading(false);
    }

    async function testSelectedSite() {
        if (!selectedSite) return;

        setTestingStates(prev => ({ ...prev, [selectedSite]: true }));
        try {
            const res = await fetch('/api/test-site', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ siteId: selectedSite })
            });

            if (res.ok) {
                const data = await res.json();
                setResults(data.results);
                setViewMode('site');
            } else {
                const error = await res.json();
                alert(error.error);
            }
        } catch (error) {
            alert('Error testing site');
        }
        setTestingStates(prev => ({ ...prev, [selectedSite]: false }));
    }

    async function approve(site, page) {
        try {
            await fetch('/api/approve', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ site, page })
            });

            // Refresh results based on current view mode
            if (viewMode === 'all') {
                await loadExistingResults();
            } else if (viewMode === 'site') {
                await viewSiteReport(site);
            }
        } catch (error) {
            alert('Error approving change');
        }
    }

    async function loadExistingResults() {
        try {
            const res = await fetch('/api/test-results');
            const data = await res.json();
            setResults(data.results || []);
        } catch (error) {
            console.log('No existing results');
        }
    }

    async function viewSiteReport(siteName) {
        try {
            const res = await fetch(`/api/site-results?siteName=${encodeURIComponent(siteName)}`);
            const data = await res.json();
            setResults(data.results);
            setViewMode('site');
            // Update selected site for consistency
            const site = sites.find(s => s.name === siteName);
            if (site) setSelectedSite(site.id.toString());
        } catch (error) {
            console.log('Error loading site report');
        }
    }

    useEffect(() => {
        loadExistingResults();
        fetchSites();
    }, []);

    return (
        <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1 style={{ margin: 0 }}>Visual Test Dashboard</h1>
                <Link href="/manage" style={{
                    padding: '10px 20px',
                    backgroundColor: '#6c757d',
                    color: 'white',
                    textDecoration: 'none',
                    borderRadius: '4px',
                    fontSize: '14px'
                }}>
                    Manage Sites & Pages
                </Link>
            </div>

            {/* Test Controls */}
            <div style={{
                marginBottom: '20px',
                padding: '20px',
                backgroundColor: 'white',
                borderRadius: '8px',
                border: '1px solid #dee2e6',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}>
                <div style={{ display: 'flex', gap: '15px', alignItems: 'end', flexWrap: 'wrap' }}>
                    <div>
                        <button
                            onClick={fetchResults}
                            disabled={loading}
                            style={{
                                padding: '10px 20px',
                                backgroundColor: loading ? '#ccc' : '#0070f3',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: loading ? 'not-allowed' : 'pointer',
                                fontSize: '16px'
                            }}
                        >
                            {loading ? 'Running Tests...' : 'Test All Sites'}
                        </button>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'end', gap: '10px' }}>
                        <div>
                            <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: '500' }}>
                                Test Individual Site:
                            </label>
                            <select
                                value={selectedSite}
                                onChange={(e) => setSelectedSite(e.target.value)}
                                style={{
                                    padding: '8px',
                                    border: '1px solid #ccc',
                                    borderRadius: '4px',
                                    minWidth: '150px'
                                }}
                            >
                                <option value="">Select a site</option>
                                {sites.map(site => (
                                    <option key={site.id} value={site.id}>{site.name}</option>
                                ))}
                            </select>
                        </div>
                        <button
                            onClick={testSelectedSite}
                            disabled={!selectedSite || testingStates[selectedSite]}
                            style={{
                                padding: '8px 16px',
                                backgroundColor: !selectedSite || testingStates[selectedSite] ? '#ccc' : '#28a745',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: !selectedSite || testingStates[selectedSite] ? 'not-allowed' : 'pointer'
                            }}
                        >
                            {testingStates[selectedSite] ? 'Testing...' : 'Test Site'}
                        </button>
                    </div>

                    {viewMode === 'site' && (
                        <button
                            onClick={() => {
                                loadExistingResults();
                                setViewMode('all');
                            }}
                            style={{
                                padding: '8px 16px',
                                backgroundColor: '#6c757d',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                            }}
                        >
                            View All Results
                        </button>
                    )}
                </div>
            </div>
            {/* Results Header */}
            {results.length > 0 && (
                <div style={{
                    marginBottom: '20px',
                    padding: '15px',
                    backgroundColor: 'white',
                    borderRadius: '8px',
                    border: '1px solid #dee2e6'
                }}>
                    <h2 style={{ margin: '0 0 10px 0' }}>
                        {viewMode === 'all' ? 'All Test Results' : `Results for ${sites.find(s => s.id == selectedSite)?.name || 'Selected Site'}`}
                    </h2>
                    <div style={{ display: 'flex', gap: '20px', fontSize: '14px' }}>
                        <span>Total Pages: <strong>{results.length}</strong></span>
                        <span>Changes Detected: <strong style={{ color: '#856404' }}>{results.filter(r => r.diffPixels > 0).length}</strong></span>
                        <span>Clean Pages: <strong style={{ color: '#28a745' }}>{results.filter(r => r.diffPixels === 0).length}</strong></span>
                    </div>
                </div>
            )}

            {/* Site Summary Cards */}
            {viewMode === 'all' && results.length > 0 && (
                <div style={{ marginBottom: '20px' }}>
                    <h3 style={{ marginBottom: '15px' }}>Site Summary</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '15px' }}>
                        {sites.map(site => {
                            const siteResults = results.filter(r => r.site === site.name);
                            const changesCount = siteResults.filter(r => r.diffPixels > 0).length;
                            const totalPages = siteResults.length;

                            if (totalPages === 0) return null;

                            return (
                                <div key={site.id} style={{
                                    padding: '15px',
                                    backgroundColor: 'white',
                                    borderRadius: '8px',
                                    border: '1px solid #dee2e6',
                                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                                }}>
                                    <h4 style={{ margin: '0 0 10px 0' }}>{site.name}</h4>
                                    <div style={{ fontSize: '14px', marginBottom: '10px' }}>
                                        <div>Pages: {totalPages}</div>
                                        <div style={{ color: changesCount > 0 ? '#856404' : '#28a745' }}>
                                            Changes: {changesCount}
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => viewSiteReport(site.name)}
                                        style={{
                                            padding: '6px 12px',
                                            backgroundColor: '#17a2b8',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '4px',
                                            cursor: 'pointer',
                                            fontSize: '12px',
                                            width: '100%'
                                        }}
                                    >
                                        View Report
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {results.length === 0 ? (
                <div style={{
                    padding: '40px',
                    textAlign: 'center',
                    backgroundColor: '#f8f9fa',
                    borderRadius: '8px',
                    border: '1px solid #dee2e6'
                }}>
                    <h3 style={{ color: '#6c757d', margin: '0 0 10px 0' }}>No test results yet</h3>
                    <p style={{ color: '#6c757d', margin: '0 0 20px 0' }}>
                        Add some sites and pages to get started, then run your first visual test.
                    </p>
                    <Link href="/manage" style={{
                        padding: '10px 20px',
                        backgroundColor: '#28a745',
                        color: 'white',
                        textDecoration: 'none',
                        borderRadius: '4px'
                    }}>
                        Add Sites & Pages
                    </Link>
                </div>
            ) : (
                <>
                    {/* Filter Controls */}
                    <div style={{
                        marginBottom: '15px',
                        display: 'flex',
                        gap: '10px',
                        alignItems: 'center',
                        padding: '10px',
                        backgroundColor: 'white',
                        borderRadius: '8px',
                        border: '1px solid #dee2e6'
                    }}>
                        <span style={{ fontWeight: '500' }}>Filter:</span>
                        <button
                            onClick={() => setFilter('all')}
                            style={{
                                padding: '6px 12px',
                                backgroundColor: filter === 'all' ? '#0070f3' : '#f8f9fa',
                                color: filter === 'all' ? 'white' : '#333',
                                border: '1px solid #dee2e6',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '12px'
                            }}
                        >
                            All ({results.length})
                        </button>
                        <button
                            onClick={() => setFilter('changes')}
                            style={{
                                padding: '6px 12px',
                                backgroundColor: filter === 'changes' ? '#856404' : '#f8f9fa',
                                color: filter === 'changes' ? 'white' : '#333',
                                border: '1px solid #dee2e6',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '12px'
                            }}
                        >
                            Changes ({results.filter(r => r.diffPixels > 0).length})
                        </button>
                        <button
                            onClick={() => setFilter('clean')}
                            style={{
                                padding: '6px 12px',
                                backgroundColor: filter === 'clean' ? '#28a745' : '#f8f9fa',
                                color: filter === 'clean' ? 'white' : '#333',
                                border: '1px solid #dee2e6',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '12px'
                            }}
                        >
                            Clean ({results.filter(r => r.diffPixels === 0).length})
                        </button>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                        <table style={{
                            width: '100%',
                            borderCollapse: 'collapse',
                            backgroundColor: 'white',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                            borderRadius: '8px',
                            overflow: 'hidden'
                        }}>
                            <thead>
                                <tr style={{ backgroundColor: '#f8f9fa' }}>
                                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #dee2e6' }}>Site</th>
                                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #dee2e6' }}>Page</th>
                                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #dee2e6' }}>Diff Pixels</th>
                                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #dee2e6' }}>Current</th>
                                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #dee2e6' }}>Previous</th>
                                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #dee2e6' }}>Diff</th>
                                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid #dee2e6' }}>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {results.filter(r => {
                                    if (filter === 'changes') return r.diffPixels > 0;
                                    if (filter === 'clean') return r.diffPixels === 0;
                                    return true;
                                }).map((r, i) => {
                                    const pageName = r.page === '/' ? 'home' : r.page.replace(/\//g, '_');
                                    const hasChanges = r.diffPixels > 0;
                                    return (
                                        <tr key={i} style={{
                                            borderBottom: '1px solid #dee2e6',
                                            backgroundColor: hasChanges ? '#fff3cd' : 'white'
                                        }}>
                                            <td style={{ padding: '12px', fontWeight: '500' }}>{r.site}</td>
                                            <td style={{ padding: '12px', fontFamily: 'monospace' }}>{r.page}</td>
                                            <td style={{
                                                padding: '12px',
                                                textAlign: 'center',
                                                color: hasChanges ? '#856404' : '#28a745',
                                                fontWeight: '600'
                                            }}>
                                                {r.diffPixels}
                                            </td>
                                            <td style={{ padding: '12px', textAlign: 'center' }}>
                                                <ScreenshotImage
                                                    src={`/screenshots/${r.site}/${pageName}_current.png`}
                                                    alt="Current screenshot"
                                                    type="current"
                                                />
                                            </td>
                                            <td style={{ padding: '12px', textAlign: 'center' }}>
                                                <ScreenshotImage
                                                    src={`/screenshots/${r.site}/${pageName}_previous.png`}
                                                    alt="Previous screenshot"
                                                    type="previous"
                                                />
                                            </td>
                                            <td style={{ padding: '12px', textAlign: 'center' }}>
                                                {hasChanges ? (
                                                    <ScreenshotImage
                                                        src={`/screenshots/${r.site}/${pageName}_diff.png`}
                                                        alt="Diff screenshot"
                                                        type="diff"
                                                    />
                                                ) : (
                                                    <div style={{
                                                        width: '150px',
                                                        height: '100px',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        backgroundColor: '#f8f9fa',
                                                        border: '1px solid #dee2e6',
                                                        borderRadius: '4px',
                                                        color: '#6c757d'
                                                    }}>
                                                        No changes
                                                    </div>
                                                )}
                                            </td>
                                            <td style={{ padding: '12px', textAlign: 'center' }}>
                                                {hasChanges ? (
                                                    <button
                                                        onClick={() => approve(r.site, r.page)}
                                                        style={{
                                                            padding: '8px 16px',
                                                            backgroundColor: '#28a745',
                                                            color: 'white',
                                                            border: 'none',
                                                            borderRadius: '4px',
                                                            cursor: 'pointer',
                                                            fontWeight: '500'
                                                        }}
                                                    >
                                                        Approve
                                                    </button>
                                                ) : (
                                                    <span style={{
                                                        color: '#28a745',
                                                        fontWeight: '600',
                                                        fontSize: '18px'
                                                    }}>
                                                        ✅ Clean
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </div>
    );
}
