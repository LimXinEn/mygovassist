import React, { useMemo, useState } from "react";

const requirementsMap = {
  driving_license: [
     "Identity Card",
     "Learner's Driving License / Probationary Driving License",
     "Passport Photo"],
  passport_application: ["Passport", "Identity Card", "Passport Photo", "Birth Certificate", "Driving License"],
  ic_replacement: ["Identity Card", "Replacement Photo"],
};

const formOptionsMap = {
  driving_license: [
    "JPJ New License Form",
    "Learner Driving License Form",
    "License Renewal Form",
  ],
  passport_application: [
    "Passport Application Form",
    "Passport Renewal Form",
    "Travel Document Form",
  ],
  ic_replacement: [
    "IC Replacement Form",
    "IC Renewal Form",
    "Lost IC Declaration Form",
  ],
};

const documentTagOptions = [
  "Auto Detect",
  "Identity Card",
  "Passport",
  "Passport Photo",
  "Replacement Photo",
  "Learner's Driving License / Probationary Driving License",
  "Birth Certificate",
];

const supportQuestionOptions = [
  "What documents do I need for driving license application?",
  "What documents do I need for passport application?",
  "What documents do I need for IC replacement?",
  "How do I use auto-fill form?",
  "Why is my document marked missing?",
  "What should I upload as passport photo?",
  "How do I submit to the government portal?",
];

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [currentPage, setCurrentPage] = useState("home");
  const [applicationType, setApplicationType] = useState("driving_license");
  const [selectedForm, setSelectedForm] = useState("JPJ New License Form");

  const [files, setFiles] = useState([]);
  const [parsedDataList, setParsedDataList] = useState([]);
  const [uploadedDocs, setUploadedDocs] = useState([]);
  const [missingDocs, setMissingDocs] = useState([]);

  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [selectedSupportQuestion, setSelectedSupportQuestion] = useState(
    supportQuestionOptions[0]
  );
  const [supportMessages, setSupportMessages] = useState([
    {
      role: "ai",
      text: "Hello! I’m MyGovAssist Customer Service AI. Choose a question and I’ll help you.",
    },
  ]);
  const [supportLoading, setSupportLoading] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    icNumber: "",
    passportNumber: "",
    address: "",
    dateOfBirth: "",
    nationality: "",
    placeOfBirth: "",
    expiryDate: "",
    gender: "",
    licenseType: "",
    applicationReason: "",
  });

  const requiredDocs = requirementsMap[applicationType] || [];

  const handleLogin = () => {
    if (!loginEmail || !loginPassword) {
      alert("Please enter email and password.");
      return;
    }
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    files.forEach((item) => {
      if (item.preview) URL.revokeObjectURL(item.preview);
    });

    setIsLoggedIn(false);
    setLoginEmail("");
    setLoginPassword("");
    setCurrentPage("home");
    setApplicationType("driving_license");
    setSelectedForm("JPJ New License Form");
    setFiles([]);
    setParsedDataList([]);
    setUploadedDocs([]);
    setMissingDocs([]);
    setLoading(false);
    setUploadSuccess(false);
    setMenuOpen(false);
    setIsSupportOpen(false);
    setSupportMessages([
      {
        role: "ai",
        text: "Hello! I’m MyGovAssist Customer Service AI. Choose a question and I’ll help you.",
      },
    ]);
    resetForm("JPJ New License Form");
  };

  const handleApplicationChange = (e) => {
    const newType = e.target.value;
    const newForm = formOptionsMap[newType][0];
    setApplicationType(newType);
    setSelectedForm(newForm);
    resetForm(newForm);
    setParsedDataList([]);
    setUploadedDocs([]);
    setMissingDocs(requirementsMap[newType] || []);
    setUploadSuccess(false);
  };

  const handleFormChange = (e) => {
    const newForm = e.target.value;
    setSelectedForm(newForm);
    mergeParsedDataIntoForm(parsedDataList, newForm);
  };

  const resetForm = (form) => {
    setFormData({
      fullName: "",
      icNumber: "",
      passportNumber: "",
      address: "",
      dateOfBirth: "",
      nationality: "",
      placeOfBirth: "",
      expiryDate: "",
      gender: "",
      licenseType:
        form === "JPJ New License Form" || form === "Learner Driving License Form"
          ? "D"
          : "",
      applicationReason:
        form === "IC Replacement Form" || form === "Lost IC Declaration Form"
          ? "Lost / Expired"
          : "",
    });
  };

  const handleUpload = (e) => {
    const selectedFiles = Array.from(e.target.files || []).map((file) => ({
      file,
      preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
      manualTag: "Auto Detect",
    }));
    setFiles((prev) => [...prev, ...selectedFiles]);
  };

  const handleManualTagChange = (index, newTag) => {
    setFiles((prev) =>
      prev.map((item, i) => (i === index ? { ...item, manualTag: newTag } : item))
    );
  };

  const removeFile = (indexToRemove) => {
    setFiles((prev) => {
      const target = prev[indexToRemove];
      if (target?.preview) URL.revokeObjectURL(target.preview);
      return prev.filter((_, index) => index !== indexToRemove);
    });
  };

  const mergeParsedDataIntoForm = (parsedDocs, formName) => {
    const merged = {
      fullName: "",
      icNumber: "",
      passportNumber: "",
      address: "",
      dateOfBirth: "",
      nationality: "",
      placeOfBirth: "",
      expiryDate: "",
      gender: "",
      licenseType: "",
      applicationReason: "",
    };

    parsedDocs.forEach((doc) => {
      merged.fullName = merged.fullName || doc.fullName || "";
      merged.icNumber = merged.icNumber || doc.icNumber || "";
      merged.passportNumber = merged.passportNumber || doc.passportNumber || "";
      merged.address = merged.address || doc.address || "";
      merged.dateOfBirth = merged.dateOfBirth || doc.dateOfBirth || "";
      merged.nationality = merged.nationality || doc.nationality || "";
      merged.placeOfBirth = merged.placeOfBirth || doc.placeOfBirth || "";
      merged.expiryDate = merged.expiryDate || doc.expiryDate || "";
      merged.gender = merged.gender || doc.gender || "";
    });

    if (
      formName === "JPJ New License Form" ||
      formName === "Learner Driving License Form"
    ) {
      merged.licenseType = "D";
    }

    if (
      formName === "IC Replacement Form" ||
      formName === "Lost IC Declaration Form"
    ) {
      merged.applicationReason = "Lost / Expired";
    }

    setFormData(merged);
  };

  const handleProcess = async () => {
    if (!files.length) {
      alert("Please upload at least one document first.");
      return;
    }

    try {
      setLoading(true);

      const form = new FormData();
      files.forEach((item) => {
        form.append("documents", item.file);
      });
      form.append("manualTags", JSON.stringify(files.map((f) => f.manualTag)));
      form.append("applicationType", applicationType);

      const response = await fetch("/api/extract", {
        method: "POST",
        body: form,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Extraction failed.");
      }

      const resultWithPreview = data.results.map((doc) => {
        const matching = files.find((f) => f.file.name === doc.fileName);
        return {
          ...doc,
          preview: matching?.preview || null,
          manualTag: matching?.manualTag || "Auto Detect",
        };
      });

      setParsedDataList(resultWithPreview);
      setUploadedDocs(data.uploadedDocs || []);
      setMissingDocs(data.missingDocs || []);
      mergeParsedDataIntoForm(resultWithPreview, selectedForm);
    } catch (error) {
      console.error(error);
      alert("AI currently unavailable, showing demo data.");
    } finally {
      setLoading(false);
    }
  };

  const handleProceedToForm = () => {
    setCurrentPage("form");
  };

  const handleUploadToGovernment = () => {
    setUploadSuccess(true);

    setTimeout(() => {
      files.forEach((item) => {
        if (item.preview) URL.revokeObjectURL(item.preview);
      });
      
      setCurrentPage("home");
      setUploadSuccess(false);
      setFiles([]);
      setParsedDataList([]);
      setUploadedDocs([]);
      setMissingDocs([]);
      setMenuOpen(false);
    
      setApplicationType("driving_license");
      setSelectedForm("JPJ New License Form");
    
      setFormData({
        fullName: "",
        icNumber: "",
        passportNumber: "",
        address: "",
        dateOfBirth: "",
        nationality: "",
        placeOfBirth: "",
        expiryDate: "",
        gender: "",
        licenseType: "",
        applicationReason: "",
      });
  }, 1500);
};

  const handleBackHome = () => {
    setCurrentPage("home");
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleOpenSupport = () => {
    setMenuOpen(false);
    setIsSupportOpen(true);
  };

  const handleCloseSupport = () => {
    setIsSupportOpen(false);
  };

  const handleAskSupport = async () => {
    if (!selectedSupportQuestion) return;

    const userMessage = { role: "user", text: selectedSupportQuestion };
    setSupportMessages((prev) => [...prev, userMessage]);
    setSupportLoading(true);

    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: selectedSupportQuestion,
          applicationType,
          uploadedDocs,
          missingDocs,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Support AI failed.");
      }

      setSupportMessages((prev) => [
        ...prev,
        { role: "ai", text: data.answer || "Sorry, I could not answer that." },
      ]);
    } catch (error) {
      setSupportMessages((prev) => [
        ...prev,
        { role: "ai", text: `Error: ${error.message}` },
      ]);
    } finally {
      setSupportLoading(false);
    }
  };

  const passportPhotoPreview = useMemo(() => {
    const tagged =
      parsedDataList.find((item) => item.detectedDocumentType === "Passport Photo") ||
      files.find((item) => item.manualTag === "Passport Photo");
    return tagged?.preview || null;
  }, [parsedDataList, files]);

  const replacementPhotoPreview = useMemo(() => {
    const tagged =
      parsedDataList.find((item) => item.detectedDocumentType === "Replacement Photo") ||
      files.find((item) => item.manualTag === "Replacement Photo");
    return tagged?.preview || null;
  }, [parsedDataList, files]);

  const renderHeader = () => (
    <div style={heroWrapperStyle}>
      <div style={headerTopRowStyle}>
        <div />

        <div style={{ position: "relative" }}>
          <button
            style={menuButtonStyle}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            ☰
          </button>

          {menuOpen && (
            <div style={menuDropdownStyle}>
              <a
                href="https://www.jpn.gov.my"
                target="_blank"
                rel="noreferrer"
                style={menuLinkStyle}
              >
                JPN Official Website
              </a>

              <a
                href="https://www.jpj.gov.my"
                target="_blank"
                rel="noreferrer"
                style={menuLinkStyle}
              >
                JPJ Official Website
              </a>

              <a
                href="https://www.imi.gov.my"
                target="_blank"
                rel="noreferrer"
                style={menuLinkStyle}
              >
                Imigresen Official Website
              </a>

              <button onClick={handleOpenSupport} style={menuSupportButtonStyle}>
                Customer Service
              </button>

              <button onClick={handleLogout} style={menuLogoutButtonStyle}>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>

      <div style={heroContentStyle}>
        <h1 style={heroMainTitleStyle}>MyGovAssist</h1>
        <p style={heroSubtitleStyle}>Government Services Assistant</p>
      </div>
    </div>
  );

  const renderFeatureCards = () => (
    <div style={featureGridStyle}>
      <div style={featureCardStyle}>
        <div style={{ ...featureIconCircleStyle, background: "#7dd3fc" }}>📩</div>
        <h3 style={featureTitleStyle}>Document Upload</h3>
        <p style={featureTextStyle}>
          Upload identity cards, passports and photos for automated document handling.
        </p>
      </div>

      <div style={featureCardStyle}>
        <div style={{ ...featureIconCircleStyle, background: "#93c5fd" }}>📄</div>
        <h3 style={featureTitleStyle}>Auto-Fill Form</h3>
        <p style={featureTextStyle}>
          Extracted details are automatically inserted into the selected application form.
        </p>
      </div>

      <div style={featureCardStyle}>
        <div style={{ ...featureIconCircleStyle, background: "#60a5fa" }}>🗂️</div>
        <h3 style={featureTitleStyle}>Official Services</h3>
        <p style={featureTextStyle}>
          Quickly access IC, JPJ and Immigration official portals through the menu.
        </p>
      </div>
    </div>
  );

  const renderSupportModal = () => {
    if (!isSupportOpen) return null;

    return (
      <div style={supportOverlayStyle} onClick={handleCloseSupport}>
        <div style={supportModalStyle} onClick={(e) => e.stopPropagation()}>
          <div style={supportHeaderStyle}>
            <div>
              <h2 style={supportTitleStyle}>Customer Service AI</h2>
              <p style={supportSubtitleStyle}>
                Choose a question and get guided help
              </p>
            </div>

            <button style={supportCloseButtonStyle} onClick={handleCloseSupport}>
              ×
            </button>
          </div>

          <div style={supportMessagesStyle}>
            {supportMessages.map((msg, index) => (
              <div
                key={index}
                style={
                  msg.role === "user"
                    ? supportUserBubbleWrapperStyle
                    : supportAiBubbleWrapperStyle
                }
              >
                <div
                  style={
                    msg.role === "user"
                      ? supportUserBubbleStyle
                      : supportAiBubbleStyle
                  }
                >
                  {msg.text}
                </div>
              </div>
            ))}
          </div>

          <div style={supportControlStyle}>
            <select
              value={selectedSupportQuestion}
              onChange={(e) => setSelectedSupportQuestion(e.target.value)}
              style={supportSelectStyle}
            >
              {supportQuestionOptions.map((question) => (
                <option key={question} value={question}>
                  {question}
                </option>
              ))}
            </select>

            <button
              onClick={handleAskSupport}
              style={primaryButtonStyle}
              disabled={supportLoading}
            >
              {supportLoading ? "Thinking..." : "Ask AI"}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderLoginPage = () => (
    <div style={loginWrapperStyle}>
      <div style={loginCardStyle}>
        <h1 style={titleStyle}>MyGovAssist</h1>
        <p style={subtitleStyle}>Login to continue</p>

        <div style={{ marginBottom: 16 }}>
          <input
            type="email"
            placeholder="Email"
            value={loginEmail}
            onChange={(e) => setLoginEmail(e.target.value)}
            style={formInputStyle}
          />
        </div>

        <div style={{ marginBottom: 20 }}>
          <input
            type="password"
            placeholder="Password"
            value={loginPassword}
            onChange={(e) => setLoginPassword(e.target.value)}
            style={formInputStyle}
          />
        </div>

        <button onClick={handleLogin} style={primaryButtonStyle}>
          Login
        </button>
      </div>
    </div>
  );

  const renderExtractedCards = () => (
    <div style={extractedCardGridStyle}>
      {parsedDataList.map((doc, index) => (
        <div key={index} style={extractedCardStyle}>
          <div style={extractedCardHeaderStyle}>
            <h3 style={{ margin: 0 }}>{doc.fileName}</h3>
            <span style={tagBadgeStyle}>{doc.detectedDocumentType}</span>
          </div>

          {doc.preview && (
            <img src={doc.preview} alt={doc.fileName} style={extractedPreviewStyle} />
          )}

          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Field</th>
                <th style={thStyle}>Value</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(doc)
                .filter(
                  ([key]) =>
                    ![
                      "fileName",
                      "preview",
                      "manualTag",
                    ].includes(key)
                )
                .map(([key, value]) => (
                  <tr key={key}>
                    <td style={tdStyle}>{formatLabel(key)}</td>
                    <td style={tdStyle}>{String(value || "-")}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );

  const renderFormFields = () => {
    if (
      selectedForm === "JPJ New License Form" ||
      selectedForm === "Learner Driving License Form" ||
      selectedForm === "License Renewal Form"
    ) {
      return (
        <>
          <label style={formLabelStyle}>Full Name</label>
          <input name="fullName" value={formData.fullName} onChange={handleInputChange} style={formInputStyle} />
          <label style={formLabelStyle}>IC Number</label>
          <input name="icNumber" value={formData.icNumber} onChange={handleInputChange} style={formInputStyle} />
          <label style={formLabelStyle}>Address</label>
          <input name="address" value={formData.address} onChange={handleInputChange} style={formInputStyle} />
          <label style={formLabelStyle}>Date of Birth</label>
          <input name="dateOfBirth" value={formData.dateOfBirth} onChange={handleInputChange} style={formInputStyle} />
          <label style={formLabelStyle}>Gender</label>
          <input name="gender" value={formData.gender} onChange={handleInputChange} style={formInputStyle} />
          <label style={formLabelStyle}>License Type</label>
          <input name="licenseType" value={formData.licenseType} onChange={handleInputChange} style={formInputStyle} />
          <label style={formLabelStyle}>Passport Photo</label>
          <div style={photoSlotStyle}>
            {passportPhotoPreview ? (
              <img src={passportPhotoPreview} alt="Passport Preview" style={photoPreviewStyle} />
            ) : (
              <span style={placeholderTextStyle}>No passport photo uploaded</span>
            )}
          </div>
        </>
      );
    }

    if (
      selectedForm === "Passport Application Form" ||
      selectedForm === "Passport Renewal Form" ||
      selectedForm === "Travel Document Form"
    ) {
      return (
        <>
          <label style={formLabelStyle}>Full Name</label>
          <input name="fullName" value={formData.fullName} onChange={handleInputChange} style={formInputStyle} />
          <label style={formLabelStyle}>Passport Number</label>
          <input name="passportNumber" value={formData.passportNumber} onChange={handleInputChange} style={formInputStyle} />
          <label style={formLabelStyle}>Nationality</label>
          <input name="nationality" value={formData.nationality} onChange={handleInputChange} style={formInputStyle} />
          <label style={formLabelStyle}>Date of Birth</label>
          <input name="dateOfBirth" value={formData.dateOfBirth} onChange={handleInputChange} style={formInputStyle} />
          <label style={formLabelStyle}>Place of Birth</label>
          <input name="placeOfBirth" value={formData.placeOfBirth} onChange={handleInputChange} style={formInputStyle} />
          <label style={formLabelStyle}>Expiry Date</label>
          <input name="expiryDate" value={formData.expiryDate} onChange={handleInputChange} style={formInputStyle} />
          <label style={formLabelStyle}>Gender</label>
          <input name="gender" value={formData.gender} onChange={handleInputChange} style={formInputStyle} />
          <label style={formLabelStyle}>Passport Photo</label>
          <div style={photoSlotStyle}>
            {passportPhotoPreview ? (
              <img src={passportPhotoPreview} alt="Passport Preview" style={photoPreviewStyle} />
            ) : (
              <span style={placeholderTextStyle}>No passport photo uploaded</span>
            )}
          </div>
        </>
      );
    }

    return (
      <>
        <label style={formLabelStyle}>Full Name</label>
        <input name="fullName" value={formData.fullName} onChange={handleInputChange} style={formInputStyle} />
        <label style={formLabelStyle}>IC Number</label>
        <input name="icNumber" value={formData.icNumber} onChange={handleInputChange} style={formInputStyle} />
        <label style={formLabelStyle}>Address</label>
        <input name="address" value={formData.address} onChange={handleInputChange} style={formInputStyle} />
        <label style={formLabelStyle}>Date of Birth</label>
        <input name="dateOfBirth" value={formData.dateOfBirth} onChange={handleInputChange} style={formInputStyle} />
        <label style={formLabelStyle}>Application Reason</label>
        <input name="applicationReason" value={formData.applicationReason} onChange={handleInputChange} style={formInputStyle} />
        <label style={formLabelStyle}>Replacement Photo</label>
        <div style={photoSlotStyle}>
          {replacementPhotoPreview ? (
            <img src={replacementPhotoPreview} alt="Replacement Preview" style={photoPreviewStyle} />
          ) : (
            <span style={placeholderTextStyle}>No replacement photo uploaded</span>
          )}
        </div>
      </>
    );
  };

  const renderHomePage = () => (
    <>
      {renderHeader()}
      <p style={welcomeTextStyle}>Welcome, {loginEmail}</p>
      {renderFeatureCards()}

      <div style={sectionStyle}>
        <label style={labelInlineStyle}>Application Type:</label>
        <select value={applicationType} onChange={handleApplicationChange} style={selectStyle}>
          <option value="driving_license">New Driving License</option>
          <option value="passport_application">Passport-based Application</option>
          <option value="ic_replacement">IC Renewal / Lost IC Replacement</option>
        </select>
      </div>

      <div style={sectionStyle}>
        <input type="file" multiple onChange={handleUpload} />
      </div>

      {files.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <p style={uploadedTextStyle}>
            <strong>Uploaded Files</strong>
          </p>

          <div style={uploadCardGridStyle}>
            {files.map((item, index) => (
              <div key={`${item.file.name}-${index}`} style={uploadCardStyle}>
                {item.preview ? (
                  <img src={item.preview} alt={item.file.name} style={uploadPreviewStyle} />
                ) : (
                  <div style={uploadPlaceholderStyle}>No Preview</div>
                )}

                <div>
                  <div style={fileNameStyle}>{item.file.name}</div>

                  <label style={smallLabelStyle}>Document Tag</label>
                  <select
                    value={item.manualTag}
                    onChange={(e) => handleManualTagChange(index, e.target.value)}
                    style={smallSelectStyle}
                  >
                    {documentTagOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>

                  <button onClick={() => removeFile(index)} style={removeButtonStyle}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={sectionStyle}>
        <button onClick={handleProcess} disabled={loading} style={primaryButtonStyle}>
          {loading ? "Processing..." : "Process Document"}
        </button>
      </div>

      <h2 style={sectionTitleStyle}>Required Documents</h2>
      <table style={tableStyle}>
        <thead>
          <tr>
            <th style={thStyle}>Document</th>
            <th style={thStyle}>Status</th>
          </tr>
        </thead>
        <tbody>
          {requiredDocs.map((doc) => (
            <tr key={doc}>
              <td style={tdStyle}>{doc}</td>
              <td style={tdStyle}>{uploadedDocs.includes(doc) ? "Uploaded" : "Missing"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={guidanceBoxStyle}>
        <strong>Guidance:</strong>
        <p style={{ marginTop: 8 }}>
          {missingDocs.length
            ? `You are missing: ${missingDocs.join(", ")}.`
            : "All required documents have been uploaded. You may proceed to the auto-fill form."}
        </p>
      </div>

      {parsedDataList.length > 0 && (
        <>
          <h2 style={sectionTitleStyle}>Extracted Information</h2>
          {renderExtractedCards()}

          <div style={{ textAlign: "center", marginTop: 30 }}>
            <button onClick={handleProceedToForm} style={primaryButtonStyle}>
              Proceed to Auto-Fill Form
            </button>
          </div>
        </>
      )}
    </>
  );

  const renderFormPage = () => (
    <>
      {renderHeader()}
      <p style={welcomeTextStyle}>Welcome, {loginEmail}</p>

      <h1 style={titleStyle}>Auto-Fill Form</h1>
      <p style={subtitleStyle}>Review and complete your selected government form</p>

      <div style={sectionStyle}>
        <label style={labelInlineStyle}>Form Type:</label>
        <select value={selectedForm} onChange={handleFormChange} style={selectStyle}>
          {formOptionsMap[applicationType].map((form) => (
            <option key={form} value={form}>
              {form}
            </option>
          ))}
        </select>
      </div>

      <div style={infoBoxStyle}>
        <strong>Application Type:</strong> {formatApplicationType(applicationType)}
      </div>

      <div style={formPaperStyle}>
        <div style={formHeaderRowStyle}>
          <div>
            <div style={formPaperTitleStyle}>{selectedForm}</div>
            <div style={formPaperSubStyle}>Government Digital Submission Form</div>
          </div>
          <div style={formStatusBadgeStyle}>Auto-Filled</div>
        </div>

        <div style={formGridStyle}>{renderFormFields()}</div>
      </div>

      <div style={formButtonRowStyle}>
        <button onClick={handleBackHome} style={secondaryButtonStyle}>
          Back to Home
        </button>

        <button onClick={handleUploadToGovernment} style={primaryButtonStyle}>
          Upload to Government Portal
        </button>
      </div>

      {uploadSuccess && (
        <div style={successBoxStyle}>
          <strong>Success:</strong> Your form has been submitted to the government portal. Returning to home page...
        </div>
      )}
    </>
  );

  if (!isLoggedIn) return renderLoginPage();

  return (
    <div style={pageStyle} onClick={() => menuOpen && setMenuOpen(false)}>
      <div style={cardStyle} onClick={(e) => e.stopPropagation()}>
        {currentPage === "home" ? renderHomePage() : renderFormPage()}
      </div>
      {renderSupportModal()}
    </div>
  );
}

function formatLabel(text) {
  return text
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}

function formatApplicationType(type) {
  if (type === "driving_license") return "New Driving License";
  if (type === "passport_application") return "Passport-based Application";
  return "IC Renewal / Lost IC Replacement";
}

const loginWrapperStyle = {
  minHeight: "100vh",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  background: "#f4f9ff",
  padding: 32,
};

const loginCardStyle = {
  width: "100%",
  maxWidth: 420,
  background: "#ffffff",
  borderRadius: 24,
  padding: 32,
  boxShadow: "0 18px 40px rgba(59, 130, 246, 0.08)",
  border: "1px solid #dbeafe",
  textAlign: "center",
};

const pageStyle = {
  minHeight: "100vh",
  display: "flex",
  justifyContent: "center",
  alignItems: "flex-start",
  background: "#f4f9ff",
  padding: 32,
};

const cardStyle = {
  width: "100%",
  maxWidth: 1180,
  background: "#ffffff",
  borderRadius: 24,
  padding: 36,
  boxShadow: "0 18px 40px rgba(59, 130, 246, 0.08)",
  border: "1px solid #dbeafe",
};

const heroWrapperStyle = {
  width: "100%",
  background: "linear-gradient(135deg, #4f9cf9, #2563eb)",
  color: "white",
  padding: "24px 28px 36px 28px",
  borderRadius: "22px",
  marginBottom: "26px",
  boxShadow: "0 14px 30px rgba(37, 99, 235, 0.18)",
};

const headerTopRowStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
};

const headerTitleStyle = {
  fontSize: "26px",
  fontWeight: 800,
  letterSpacing: "-0.5px",
};

const menuButtonStyle = {
  border: "none",
  background: "rgba(255,255,255,0.18)",
  color: "white",
  fontSize: "24px",
  borderRadius: 12,
  padding: "8px 14px",
  cursor: "pointer",
};

const menuDropdownStyle = {
  position: "absolute",
  top: "52px",
  right: 0,
  width: "250px",
  background: "#ffffff",
  border: "1px solid #dbeafe",
  borderRadius: 16,
  boxShadow: "0 12px 30px rgba(59, 130, 246, 0.14)",
  padding: 12,
  zIndex: 50,
};

const menuLinkStyle = {
  display: "block",
  textDecoration: "none",
  color: "#1d4ed8",
  background: "#f8fbff",
  padding: "12px 14px",
  borderRadius: 10,
  marginBottom: 8,
  fontWeight: 600,
};

const menuSupportButtonStyle = {
  width: "100%",
  border: "none",
  background: "#eff6ff",
  color: "#1d4ed8",
  padding: "12px 14px",
  borderRadius: 10,
  cursor: "pointer",
  fontWeight: 700,
  marginBottom: 8,
};

const menuLogoutButtonStyle = {
  width: "100%",
  border: "none",
  background: "#dbeafe",
  color: "#1d4ed8",
  padding: "12px 14px",
  borderRadius: 10,
  cursor: "pointer",
  fontWeight: 700,
};

const heroContentStyle = {
  marginTop: 18,
  textAlign: "center",
};

const heroMainTitleStyle = {
  fontSize: "52px",
  fontWeight: 800,
  margin: "0 0 10px 0",
  letterSpacing: "-1px",
};

const heroSubtitleStyle = {
  margin: "10px 0 0 0",
  fontSize: "18px",
  opacity: 0.95,
  fontWeight: 500,
};

const welcomeTextStyle = {
  marginBottom: 18,
  color: "#335b8e",
  fontWeight: 500,
};

const titleStyle = {
  textAlign: "center",
  marginBottom: 10,
  fontSize: "54px",
  fontWeight: 800,
  color: "#2563eb",
  letterSpacing: "-1px",
};

const subtitleStyle = {
  textAlign: "center",
  marginTop: 0,
  marginBottom: 30,
  color: "#5b7aa3",
  fontSize: "18px",
};

const sectionStyle = {
  marginBottom: 20,
  textAlign: "center",
};

const labelInlineStyle = {
  marginRight: 10,
  fontWeight: "600",
  color: "#335b8e",
};

const uploadedTextStyle = {
  textAlign: "center",
  marginBottom: 12,
  fontSize: "18px",
  color: "#1e3a5f",
};

const sectionTitleStyle = {
  textAlign: "center",
  marginTop: 34,
  marginBottom: 20,
  color: "#1d4ed8",
  fontSize: "24px",
};

const tableStyle = {
  width: "100%",
  borderCollapse: "collapse",
  marginBottom: 24,
  background: "white",
  borderRadius: 14,
  overflow: "hidden",
};

const thStyle = {
  border: "1px solid #dbeafe",
  padding: 14,
  textAlign: "left",
  background: "#eff6ff",
  color: "#2563eb",
  fontWeight: 700,
};

const tdStyle = {
  border: "1px solid #dbeafe",
  padding: 14,
  textAlign: "left",
  color: "#334155",
};

const formGridStyle = {
  display: "grid",
  gridTemplateColumns: "220px 1fr",
  gap: 18,
  alignItems: "center",
  marginTop: 24,
};

const formInputStyle = {
  padding: 14,
  borderRadius: 14,
  border: "1px solid #93c5fd",
  width: "100%",
  boxSizing: "border-box",
  background: "#fafdff",
  fontSize: "15px",
};

const selectStyle = {
  padding: 12,
  borderRadius: 12,
  border: "1px solid #bfdbfe",
  width: "100%",
  maxWidth: 340,
  boxSizing: "border-box",
  background: "#f8fbff",
};

const smallSelectStyle = {
  padding: 10,
  borderRadius: 10,
  border: "1px solid #bfdbfe",
  width: "100%",
  boxSizing: "border-box",
  marginTop: 6,
  marginBottom: 12,
  background: "#f8fbff",
};

const primaryButtonStyle = {
  padding: "12px 22px",
  borderRadius: 14,
  border: "none",
  cursor: "pointer",
  background: "#60a5fa",
  color: "white",
  fontWeight: 700,
  fontSize: "15px",
  boxShadow: "0 10px 20px rgba(96, 165, 250, 0.18)",
};

const secondaryButtonStyle = {
  padding: "12px 22px",
  borderRadius: 14,
  border: "1px solid #bfdbfe",
  cursor: "pointer",
  background: "#ffffff",
  color: "#2563eb",
  fontWeight: 700,
};

const guidanceBoxStyle = {
  marginTop: 10,
  marginBottom: 20,
  padding: 18,
  background: "#eff6ff",
  borderRadius: 16,
  border: "1px solid #bfdbfe",
  color: "#1d4ed8",
};

const successBoxStyle = {
  marginTop: 20,
  padding: 18,
  background: "#e0f2fe",
  borderRadius: 16,
  border: "1px solid #7dd3fc",
  color: "#0c4a6e",
};

const infoBoxStyle = {
  marginBottom: 20,
  padding: 18,
  background: "#eef8ff",
  borderRadius: 16,
  border: "1px solid #bae6fd",
  color: "#0f4c81",
};

const formButtonRowStyle = {
  display: "flex",
  justifyContent: "space-between",
  gap: 16,
  marginTop: 24,
};

const uploadCardGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
  gap: 18,
};

const uploadCardStyle = {
  background: "#fafdff",
  border: "1px solid #dbeafe",
  borderRadius: 18,
  padding: 16,
  boxShadow: "0 8px 20px rgba(96, 165, 250, 0.06)",
};

const uploadPreviewStyle = {
  width: "100%",
  height: 180,
  objectFit: "cover",
  borderRadius: 14,
  marginBottom: 12,
  background: "#eff6ff",
};

const uploadPlaceholderStyle = {
  width: "100%",
  height: 180,
  borderRadius: 14,
  marginBottom: 12,
  background: "#eff6ff",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  color: "#64748b",
};

const fileNameStyle = {
  fontWeight: 700,
  color: "#1d4ed8",
  marginBottom: 8,
  wordBreak: "break-word",
};

const smallLabelStyle = {
  fontSize: "13px",
  color: "#5b7aa3",
};

const removeButtonStyle = {
  padding: "8px 12px",
  borderRadius: 10,
  border: "none",
  cursor: "pointer",
  background: "#dbeafe",
  color: "#1d4ed8",
  fontWeight: 600,
};

const extractedCardGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
  gap: 20,
};

const extractedCardStyle = {
  background: "#fafdff",
  border: "1px solid #dbeafe",
  borderRadius: 18,
  padding: 18,
  boxShadow: "0 8px 18px rgba(96, 165, 250, 0.06)",
};

const extractedCardHeaderStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 12,
  marginBottom: 12,
};

const extractedPreviewStyle = {
  width: "100%",
  height: 180,
  objectFit: "cover",
  borderRadius: 14,
  marginBottom: 14,
  background: "#eff6ff",
};

const tagBadgeStyle = {
  background: "#dbeafe",
  color: "#2563eb",
  borderRadius: 999,
  padding: "6px 12px",
  fontSize: "12px",
  fontWeight: 700,
};

const formPaperStyle = {
  background: "#fbfdff",
  border: "1px solid #dbeafe",
  borderRadius: 24,
  padding: 28,
  boxShadow: "0 15px 35px rgba(96, 165, 250, 0.08)",
};

const formHeaderRowStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 12,
  marginBottom: 22,
  paddingBottom: 18,
  borderBottom: "1px dashed #93c5fd",
};

const formPaperTitleStyle = {
  fontSize: "28px",
  fontWeight: 800,
  color: "#1d4ed8",
};

const formPaperSubStyle = {
  marginTop: 6,
  color: "#5b7aa3",
};

const formStatusBadgeStyle = {
  background: "#dbeafe",
  color: "#2563eb",
  borderRadius: 999,
  padding: "8px 14px",
  fontSize: "13px",
  fontWeight: 700,
};

const formLabelStyle = {
  fontWeight: 700,
  color: "#335b8e",
};

const photoSlotStyle = {
  minHeight: 180,
  borderRadius: 16,
  border: "1px dashed #93c5fd",
  background: "#f0f9ff",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 12,
};

const photoPreviewStyle = {
  maxWidth: "100%",
  maxHeight: 220,
  borderRadius: 14,
  objectFit: "cover",
};

const placeholderTextStyle = {
  color: "#2563eb",
  fontWeight: 500,
};

const featureGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: 24,
  marginBottom: 32,
};

const featureCardStyle = {
  background: "#fafdff",
  border: "1px solid #dbeafe",
  borderRadius: 20,
  padding: 24,
  textAlign: "center",
  boxShadow: "0 8px 18px rgba(96, 165, 250, 0.06)",
};

const featureIconCircleStyle = {
  width: 150,
  height: 150,
  borderRadius: "50%",
  margin: "0 auto 18px auto",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "58px",
  color: "white",
  boxShadow: "0 10px 18px rgba(0,0,0,0.08)",
};

const featureTitleStyle = {
  marginBottom: 8,
  color: "#1d4ed8",
  fontSize: "22px",
};

const featureTextStyle = {
  color: "#5b7aa3",
  fontSize: "15px",
  lineHeight: 1.5,
};

const supportOverlayStyle = {
  position: "fixed",
  inset: 0,
  background: "rgba(15, 23, 42, 0.35)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  zIndex: 100,
  padding: 20,
};

const supportModalStyle = {
  width: "100%",
  maxWidth: 680,
  background: "#ffffff",
  borderRadius: 22,
  border: "1px solid #dbeafe",
  boxShadow: "0 20px 45px rgba(15, 23, 42, 0.18)",
  padding: 22,
};

const supportHeaderStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  marginBottom: 18,
};

const supportTitleStyle = {
  margin: 0,
  color: "#1d4ed8",
  fontSize: "28px",
};

const supportSubtitleStyle = {
  marginTop: 6,
  marginBottom: 0,
  color: "#5b7aa3",
};

const supportCloseButtonStyle = {
  border: "none",
  background: "#eff6ff",
  color: "#1d4ed8",
  width: 42,
  height: 42,
  borderRadius: 12,
  fontSize: "24px",
  cursor: "pointer",
};

const supportMessagesStyle = {
  background: "#f8fbff",
  border: "1px solid #dbeafe",
  borderRadius: 16,
  padding: 16,
  height: 320,
  overflowY: "auto",
  marginBottom: 16,
};

const supportUserBubbleWrapperStyle = {
  display: "flex",
  justifyContent: "flex-end",
  marginBottom: 12,
};

const supportAiBubbleWrapperStyle = {
  display: "flex",
  justifyContent: "flex-start",
  marginBottom: 12,
};

const supportUserBubbleStyle = {
  maxWidth: "80%",
  background: "#60a5fa",
  color: "white",
  padding: "12px 14px",
  borderRadius: "16px 16px 4px 16px",
  lineHeight: 1.5,
};

const supportAiBubbleStyle = {
  maxWidth: "80%",
  background: "#eaf4ff",
  color: "#1e3a5f",
  padding: "12px 14px",
  borderRadius: "16px 16px 16px 4px",
  lineHeight: 1.5,
};

const supportControlStyle = {
  display: "flex",
  gap: 12,
  alignItems: "center",
};

const supportSelectStyle = {
  flex: 1,
  padding: 12,
  borderRadius: 12,
  border: "1px solid #bfdbfe",
  background: "#f8fbff",
};

export default App;