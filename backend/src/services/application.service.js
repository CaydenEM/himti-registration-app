const applicationRepository = require('../repositories/application.repository');
const divisionRepository = require('../repositories/division.repository');
const ApiError = require('../utils/ApiError');

class ApplicationService {
  async validateDivisions(divisionIds) {
    const uniqueIds = [...new Set(divisionIds)];
    if (uniqueIds.length !== divisionIds.length) {
      throw new ApiError(422, 'Division priorities must be different.', 'DUPLICATE_DIVISION_PRIORITY');
    }

    const divisions = await Promise.all(uniqueIds.map((id) => divisionRepository.findById(id)));
    for (const division of divisions) {
      if (!division) {
        throw new ApiError(404, 'Division not found.', 'DIVISION_NOT_FOUND');
      }
      if (!division.is_active) {
        throw new ApiError(422, 'Selected division is currently inactive.', 'DIVISION_INACTIVE');
      }
    }
  }

  async submitApplication(userId, applicationData) {
    // check for existing application
    const existingApplication = await applicationRepository.findByUserId(userId);
    if (existingApplication) {
      throw new ApiError(409, 'You have already submitted an application.', 'APPLICATION_ALREADY_EXISTS');
    }

    await this.validateDivisions([
      applicationData.divisionId,
      applicationData.divisionId2,
      applicationData.divisionId3,
    ]);

    const application = await applicationRepository.create({
      ...applicationData,
      userId
    });

    return application;
  }

  async getMyApplication(userId) {
    return (await applicationRepository.findByUserId(userId)) || null;
  }

  async updateMyApplication(userId, updateData) {
    const existingApplication = await applicationRepository.findByUserId(userId);
    
    if (!existingApplication) {
      throw new ApiError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    if (existingApplication.status !== 'PENDING') {
      throw new ApiError(422, 'Only pending applications can be edited.', 'APPLICATION_NOT_EDITABLE');
    }

    if (updateData.divisionId || updateData.divisionId2 || updateData.divisionId3) {
      await this.validateDivisions([
        updateData.divisionId || existingApplication.division_id,
        updateData.divisionId2 || existingApplication.division_id_2,
        updateData.divisionId3 || existingApplication.division_id_3,
      ]);
    }

    const updatedApplication = await applicationRepository.updatePendingApplication(
      existingApplication.id,
      updateData
    );

    return updatedApplication;
  }
}

module.exports = new ApplicationService();
