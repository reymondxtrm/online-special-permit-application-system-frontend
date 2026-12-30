import React, { forwardRef, useEffect, useState } from "react";
import logo from "../../../../../assets/images/cgbLogo.png";
import "./OccupationalCertificate.css";
import butuanOnLogo from "../../../../../assets/images/butuanOnLogoRising.png";
import axios from "axios";
import QrCodeGenerator from "../Certification/CertificateSections/QrCodeGenerator";
import { REVISION_CODE } from "assets/data/data";

const LONG_DATE = { year: "numeric", month: "long", day: "numeric" };

// "JUAN DELA CRUZ III" -> "Juan Dela Cruz III" (roman-numeral suffixes stay upper)
const titleCase = (text) =>
  (text || "")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\b(i{2,3}|iv|vi{0,3}|ix)\b/gi, (m) => m.toUpperCase());

// Date-only strings parse as UTC; format in UTC so the day never shifts.
const longDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-US", {
        ...LONG_DATE,
        timeZone: "UTC",
      })
    : "";

const calculateAge = (birthDate) => {
  if (!birthDate) return "";
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

const OccupationalCertificate = forwardRef(({ applicationDetails }, ref) => {
  const [currentImage, setCurrentImage] = useState(null);

  const isCompany = applicationDetails?.user?.account_type === "company";
  const person = isCompany
    ? applicationDetails?.corporation_member
    : applicationDetails?.user;
  const details = isCompany
    ? person?.user_details_morph
    : person?.user_details;
  const address = isCompany
    ? person?.user_addresses_morph?.[0]
    : person?.user_addresses?.[0];
  const occupation = isCompany
    ? person?.user_occupation_details_morph
    : person?.user_occupation_details;
  const payment = applicationDetails?.order_of_payment?.payment_detail;

  const name = titleCase(
    [person?.fname, person?.mname, person?.lname, person?.suffix]
      .filter(Boolean)
      .join(" "),
  );

  const validUntil = new Date();
  validUntil.setFullYear(validUntil.getFullYear() + 1);

  useEffect(() => {
    if (!applicationDetails) return;
    const fetchImage = async () => {
      try {
        const response = await axios({
          url: "/api/admin/attachment",
          method: "GET",
          params: { filepath: applicationDetails?.uploaded_file?.id_picture },
          responseType: "blob",
        });
        if (response?.data) setCurrentImage(URL.createObjectURL(response.data));
      } catch (error) {
        console.log(error?.response?.data?.message || error);
      }
    };
    fetchImage();
  }, [applicationDetails]);

  return (
    <div className="op-sheet" ref={ref}>
      {/* FRONT */}
      <div className="op-card op-front">
        <div className="op-header">
          <img src={logo} className="op-logo" alt="" />
          <div>
            <p>Republic of the Philippines</p>
            <p>City Government of Butuan</p>
          </div>
        </div>
        <div className="op-title">OCCUPATIONAL PERMIT</div>

        <div className="op-photo">
          {currentImage ? (
            <img src={currentImage} alt="ID" />
          ) : (
            <span>ID PICTURE</span>
          )}
        </div>
        <div className="op-permit-no">
          Permit No.: {applicationDetails?.reference_no}
        </div>

        <div
          className="op-name"
          style={{ fontSize: name.length > 34 ? "12px" : "14px" }}
        >
          {name}
        </div>
        <div className="op-occupation">
          Occupation: <b>{titleCase(occupation?.position)}</b>
        </div>

        <div className="op-signatory">
          <span className="op-signatory-name">
            Atty. Lawrence Lemuel H. Fortun
          </span>
          <span>City Mayor</span>
          <span className="op-authority">
            For and by authority of the City Mayor:
          </span>
        </div>
        {/* blank space for the digital signature applied on the PDF */}
        <div className="op-signature-space" />
        <div className="op-signatory">
          <span className="op-signatory-name">Atty. Moshi Ariel S. Cahoy</span>
          <span>City Government Department Head II</span>
        </div>

        <div className="op-front-footer">
          <img src={butuanOnLogo} className="op-butuan-on" alt="" />
          <span>{REVISION_CODE.occupational_permit}</span>
        </div>
      </div>

      {/* BACK */}
      <div className="op-card op-back">
        <div className="op-pill">Company Information</div>
        <div className="op-label">Company Name</div>
        <div className="op-value">{titleCase(occupation?.company_name)}</div>
        <div className="op-label op-mt">Company Address</div>
        <div className="op-value">
          {titleCase(occupation?.employeer_address)}
        </div>

        <div className="op-pill">Personal Information</div>
        <div className="op-grid">
          <span>Date of Birth:</span>
          <b>{longDate(details?.birthdate)}</b>
          <span>Age:</span>
          <b>{calculateAge(details?.birthdate)}</b>
          <span>Sex:</span>
          <b>{titleCase(person?.sex)}</b>
          <span>Home Address:</span>
          <b>{titleCase(address?.full_address)}</b>
        </div>

        <div className="op-pill">Emergency Contact</div>
        <div className="op-value">
          {titleCase(details?.emergency_contact_name)}
        </div>
        <div className="op-grid op-mt">
          <span>Relationship:</span>
          <b>{titleCase(details?.emergency_contact_relationship)}</b>
          <span>Contact Number:</span>
          <b>{details?.emergency_contact_number}</b>
        </div>

        <div className="op-back-footer">
          <QrCodeGenerator specialPermitId={applicationDetails?.id} size={62} />
          <div className="op-or">
            <div>
              Official Receipt No: <b>{payment?.or_no}</b>
            </div>
            <div>
              Date of Official Receipt:{" "}
              <b>
                {payment?.created_at &&
                  new Date(payment.created_at).toLocaleDateString("en-US")}
              </b>
            </div>
          </div>
        </div>
        <div className="op-note">
          Note: This permit is valid until{" "}
          {validUntil.toLocaleDateString("en-US", LONG_DATE)}.
        </div>
      </div>
    </div>
  );
});
OccupationalCertificate.displayName = "OccupationalPermit";
export default OccupationalCertificate;
