import React from 'react';

/**
 * Netrider Certificate Template - Responsive Version
 * Usage: <CertificateTemplate ref={ref} studentName="..." courseName="..." teacherName="..." certId="..." completedAt="..." />
 */
const CertificateTemplate = React.forwardRef(({
  studentName = 'Student Name',
  courseName = 'Course Name',
  teacherName = 'Teacher Name',
  certId = 'NTR-XXXXXX-XXXXX',
  logoUrl = '/netrider_logo.png',
  completedAt = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
}, ref) => {
  const [logoError, setLogoError] = React.useState(false);

  return (
    <div
      ref={ref}
      style={{ 
        fontFamily: "'Inter', 'Georgia', serif", 
        backgroundColor: '#ffffff', // Pure white background
        width: '640px',
        height: '880px',
        color: '#1e293b',
        boxSizing: 'border-box',
        margin: '0',
        position: 'relative',
        display: 'block',
        border: 'none',
        outline: 'none',
        boxShadow: 'none' // Remove any shadow that could bleed into canvas
      }}
      className="certificate-container"
    >
      {/* 1. BACKGROUND DECORATION (Simple circles, no gradients) */}
      <div style={{
        position: 'absolute', top: '-100px', left: '-100px', width: '300px', height: '300px',
        backgroundColor: '#f8fafc', borderRadius: '50%', zIndex: 0
      }} />
      <div style={{
        position: 'absolute', bottom: '-100px', right: '-100px', width: '300px', height: '300px',
        backgroundColor: '#f8fafc', borderRadius: '50%', zIndex: 0
      }} />

      {/* 2. BORDER FRAME (Explicit layers to avoid bleed) */}
      {/* Outer Main Border */}
      <div style={{
        position: 'absolute', top: '20px', left: '20px', right: '20px', bottom: '20px',
        border: '8px solid #1e293b',
        borderRadius: '2px', zIndex: 1
      }} />
      {/* Inner Amber Border (Replaces box-shadow to avoid canvas fill bug) */}
      <div style={{
        position: 'absolute', top: '28px', left: '28px', right: '28px', bottom: '28px',
        border: '2px solid #f59e0b',
        borderRadius: '1px', zIndex: 1
      }} />
      
      {/* Corner Brackets */}
      {['top:20px;left:20px', 'top:20px;right:20px', 'bottom:20px;left:20px', 'bottom:20px;right:20px'].map((style, i) => {
          const parts = style.split(';');
          const styleObj = { position: 'absolute', zIndex: 2, padding: '25px' };
          parts.forEach(p => { const [k, v] = p.split(':'); styleObj[k] = v; });
          return (
            <div key={i} style={styleObj}>
              <div style={{ width: '40px', height: '40px', border: '1.5px solid #f59e0b', borderRadius: '2px' }} />
            </div>
          );
      })}

      {/* 3. CONTENT CONTAINER */}
      <div style={{ 
        position: 'relative', zIndex: 3, 
        padding: '80px 60px', 
        textAlign: 'center', 
        height: '100%',
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'transparent'
      }}>
        
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {/* LOGO */}
            <div style={{ marginBottom: '40px', height: '70px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            {!logoError ? (
                <img 
                src={`${logoUrl}`} 
                alt="Netrider Logo" 
                style={{ maxHeight: '100%', maxWidth: '240px', objectFit: 'contain' }}
                onError={() => setLogoError(true)}
                />
            ) : (
                <div style={{ fontSize: '20px', fontWeight: '950', letterSpacing: '2px', color: '#1e293b' }}>NETRIDER</div>
            )}
            </div>

            {/* HEADER TEXT */}
            <h2 style={{ 
            color: '#64748b', fontSize: '11px', letterSpacing: '8px', 
            textTransform: 'uppercase', fontWeight: '900', margin: '0 0 10px 0' 
            }}>
            Certificate of Completion
            </h2>
            <div style={{ width: '40px', height: '2px', backgroundColor: '#f59e0b', marginBottom: '40px' }} />

            <p style={{ color: '#475569', fontSize: '14px', fontStyle: 'italic', marginBottom: '20px' }}>
            This is to officially recognize that
            </p>

            {/* RECIPIENT NAME */}
            <div style={{
            fontSize: '38px', fontWeight: 'bold', color: '#0f172a',
            fontFamily: "'Times New Roman', serif",
            letterSpacing: '0.5px',
            marginBottom: '5px',
            width: '85%',
            borderBottom: '1px solid #e2e8f0',
            paddingBottom: '10px'
            }}>
            {studentName}
            </div>

            <p style={{ color: '#475569', fontSize: '14px', margin: '30px 0 10px' }}>
            has honorably mastered all requirements for the course
            </p>

            {/* COURSE NAME */}
            <div style={{
            fontSize: '22px', fontWeight: '900', color: '#1e293b',
            textTransform: 'uppercase', letterSpacing: '1.5px',
            backgroundColor: '#f8fafc', padding: '12px 25px', borderRadius: '8px',
            border: '1px solid #e2e8f0',
            margin: '10px 0 20px',
            maxWidth: '90%'
            }}>
            {courseName}
            </div>

            <p style={{ color: '#64748b', fontSize: '13px', marginBottom: '20px' }}>
            Instructed by the master educator <strong style={{ color: '#0f172a' }}>{teacherName}</strong>
            </p>
        </div>

        {/* 4. FOOTER */}
        <div style={{ width: '100%', borderTop: '1px solid #f1f5f9', paddingTop: '40px', paddingBottom: '30px' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
            {/* Left: Metadata */}
            <div style={{ textAlign: 'left' }}>
              <div style={{ marginBottom: '20px' }}>
                <p style={{ color: '#64748b', fontSize: '8px', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '3px' }}>Issue Date</p>
                <p style={{ color: '#1e293b', fontWeight: '900', fontSize: '12px' }}>{completedAt}</p>
              </div>
              <div>
                <p style={{ color: '#64748b', fontSize: '8px', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '3px' }}>Verify ID</p>
                <p style={{ color: '#0f172a', fontWeight: '700', fontSize: '11px', fontFamily: 'monospace' }}>{certId}</p>
              </div>
            </div>

            {/* Right: Signature Area */}
            <div style={{ textAlign: 'center' }}>
                <div style={{ borderBottom: '1px solid #94a3b8', marginBottom: '6px', width: '180px' }}>
                  <p style={{ 
                    fontFamily: "'Dancing Script', cursive", 
                    fontSize: '26px', 
                    color: '#1e3a8a',
                    marginBottom: '-8px',
                    transform: 'rotate(-2deg)'
                  }}>
                    Humayun Khan
                  </p>
                </div>
                <p style={{ color: '#1e2937', fontWeight: '900', fontSize: '11px', marginBottom: '1px' }}>HUMAYUN KHAN</p>
                <p style={{ color: '#64748b', fontSize: '9px', letterSpacing: '1px', textTransform: 'uppercase' }}>CEO & Founder, Netrider Academy</p>
            </div>
          </div>

          {/* FOOTER FINE PRINT */}
          <div style={{ marginTop: '10px', opacity: 0.3 }}>
            <p style={{ color: '#64748b', fontSize: '7px', letterSpacing: '1px' }}>NETRIDER ACADEMY OF EXCELLENCE • OFFICIAL CREDENTIAL DOCUMENT</p>
          </div>
        </div>
      </div>
    </div>
  );
});

CertificateTemplate.displayName = 'CertificateTemplate';
export default CertificateTemplate;
