import React from "react";

export default function DepartmentHeadSignatory({ permitType }) {
  return (
    <div className="dept-head-signatory">
      <div className="signatory-section">
        <p className="dept-head-name">ATTY. MOSHI ARIEL S. CAHOY</p>
      </div>
      <div className="signatory-section">
        <p className="dept-head-position">City Government Department Head II</p>
      </div>
      {permitType === "good_moral" && (
        <div className="signatory-section">
          <p className="dept-head-position">
            City Business Permits and Licensing Department
          </p>
        </div>
      )}
    </div>
  );
}
